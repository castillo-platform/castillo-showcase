#!/usr/bin/env node
/* Abnahme des Entwurfs mit Playwright.
   Alle Richtungen × Apps × Ansichten (Tabs, Bausteine, Detailseiten) bei 390×844, 375×667, 1440×900 (iPhone- und
   Desktop-Rahmen) in Chromium und in WebKit mit devices['iPhone 15'].
   Dazu 320×568, Textgröße +2 (Wurzel 19 px) und Mehr Kontrast (prefers-contrast: more).
   Prüft: Überlauf und abgeschnittene Werte, Tap-Ziele (≥44, Desktop ≥24), Console, axe (wcag2a/aa, 21aa, 22aa),
   Tastatur (Durchlauf mit sichtbarem Fokus, Sheet-Falle, Push-/Pop-Fokus) und Interaktionen.
   Runde 4: Prototypen a/, b/, c/ (Body-Scroll, Snap-Sheet, ohne Randgeste) bei 320/375/390/402/430/440, 1440 und
   WebKit iPhone 15; Eckbereich (cornerSafe, Display-Radius 62 + 8 px Puffer) bei 402×874 und 440×956 mit Gegenprobe;
   Vollbild-Sprung aus Entwurf und Vergleich behält Route; Vergleichsseite.
   Runde 5: Querformat mit simulierter Insel (59 px links bzw. rechts), schnelles Zurück/Vor ohne Pause, Zähler nach
   Löschen, Kopfzahl der Paper-Karten, Fokus im Mehr-Sheet, Reduced Motion im Prototyp, axe landmark-one-main,
   Vergleichsseite (gleich hohe Karten, ein Live-Prototyp gleichzeitig, iPhone-Matrix mit App-Umschalter).
   Runde 6: Farbstufen (zurückhaltend, ausgewogen, kräftig) × Richtung × App: axe-Kontrast, Grafik-Kontrast ≥3
   (eigene Icons, aktives Tab, Fortschritt, Fokusring), Owner-Regeln (keine Verläufe, kein Glas, keine farbigen
   Kartenränder; getönter Seiten-, Kopf- und Tab-Grund nur und immer in kräftig, Karten dort weiss), Schalter im Mehr-Sheet.
   Runde 7: Layout (tests/layout-checks.js: Überschneidungen, Überlauf, abgeschnittener Text, Notumbruch) in jeder
   Entwurfs- und Prototyp-Ansicht und als Matrix Vergleich/Kit/Prototypen × 8 Breiten × 3 Stufen × 2 Marken, mit
   Gegenprobe; Links: jede öffentliche URL (tests/public-urls.js) lädt und rendert, keine veröffentlichte Datei fehlt.
   Runde 9: Richtungen D (Glas), E (Energy), F (Kombi: Glas-Navigation von D, Rest nach A, C, E) in allen Prüfungen. Owner-Regeln je Richtung: A bis C ohne
   Glas; D Glas nur auf Tab-Leiste, Glas-Suche, Kopfband und Sheet, höchstens drei Flächen, Text auf Glas ≥4.5 (Grafik ≥3)
   im schlimmsten Fall über App-, Daten- und Tintenfarbe (glassChecks); E tonale Seite (hell, nur leicht getönt).
   Phase C (Energy): Verläufe nur am App-Logo (alle Richtungen), im Seitengrund von D, E und F (Glas) ausser zurückhaltend,
   in E an FAB, Kennzahl-Fläche und KI-Lichtkante (nur während die KI arbeitet). Scroll-Ruckeln von A, D und F in WebKit gemessen (--only=jank, Bericht ohne Grenzwert).
   Aufruf: AXE_DIR=<pfad zu axe-core> node tests/accept.js [--quick] [--only=mock|proto|farbe|layout|links|jank] [--farbe=<stufe>] [--jobs=N] [--shard=i/n]
     --jobs: parallele Browser-Kontexte (Standard min(12, Kerne/2)); --shard: nur jede n-te Aufgabe ab i (für mehrere Maschinen)
     --quick: nur Richtung A (Schnelllauf; Querformat-Fehler je Richtung zeigt erst der volle Lauf)
     --farbe: Entwurf und Prototyp in dieser Stufe statt ausgewogen
   Bilder für Vergleichsseite und Installation erzeugt tools/assets.js (kein Test).
   Module: playwright (global oder lokal), axe-core (AXE_DIR oder lokal). */
'use strict';
const path = require('path');
const fs = require('fs');
const load = (names) => { for (const n of names) { try { return require(n); } catch { /* weiter */ } } throw new Error('Modul fehlt: ' + names[0]); };
const globalDir = (() => { try { return require('child_process').execSync('npm root -g', { encoding: 'utf8' }).trim(); } catch { return ''; } })();
const pw = load(['playwright', path.join(globalDir, 'playwright')]);
const axePath = (() => { for (const d of [process.env.AXE_DIR, path.join(__dirname, 'node_modules/axe-core'), path.join(globalDir, 'axe-core')].filter(Boolean)) { const f = path.join(d, 'axe.min.js'); if (fs.existsSync(f)) return f; } throw new Error('axe-core fehlt (AXE_DIR setzen)'); })();
const AXE = fs.readFileSync(axePath, 'utf8');
const { layoutChecks } = require('./layout-checks.js');
const PUBLIC = require('./public-urls.js');
/* Über HTTP ausliefern: WebKit meldet bei file:// eigene Zugriffsfehler in der Console */
const http = require('http');
const ROOT = path.resolve(__dirname, '..', '..', '..');
const TYPES = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.woff2': 'font/woff2', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webmanifest': 'application/manifest+json' };
const server = http.createServer((req, res) => {
  let f = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]));
  if (f.startsWith(ROOT) && fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, 'index.html');
  if (!f.startsWith(ROOT) || !fs.existsSync(f)) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' });
  fs.createReadStream(f).pipe(res);
});
let URL = '', BASE = '';
const QUICK = process.argv.includes('--quick');
const ONLY = (process.argv.find((a) => a.startsWith('--only=')) || '').slice(7);
/* --farbe=zurueckhaltend|ausgewogen|kraeftig: ganze Abnahme in einer Farbstufe (Standard ausgewogen, wie ohne ?farbe) */
const FARBE = (process.argv.find((a) => a.startsWith('--farbe=')) || '').slice(8);
const FARBEN = ['zurueckhaltend', 'ausgewogen', 'kraeftig'];
const farbeInit = async (ctx, f) => { if (f) await ctx.addInitScript((x) => document.addEventListener('DOMContentLoaded', () => document.documentElement.setAttribute('data-cs-farbe', x)), f); };

const THEMES = ['a', 'b', 'c', 'd', 'e', 'f'];
const APPS = ['finance', 'paper', 'omni', 'cook', 'read'];
const VIEWS = {
  finance: ['app/{d}/home', 'app/{d}/list', 'app/{d}/goals', 'kit/{d}/home', 'app/{d}/home/booking:1', 'app/{d}/home/booking:1/cat:1', 'app/{d}/home/account:depot', 'app/{d}/goals/goal:g2', 'app/{d}/home/booking:1/receipt:1', 'app/{d}/home/profil', 'app/{d}/home/suggest:finance', 'app/{d}/monat', 'app/{d}/vermoegen', 'app/{d}/ausgaben', 'app/{d}/vermoegen/analyse:depot', 'app/{d}/home/pending:all'],
  paper: ['app/{d}/home', 'app/{d}/list', 'app/{d}/due', 'kit/{d}/home', 'app/{d}/home/doc:p1', 'app/{d}/home/doc:p5', 'app/{d}/home/kind:Rechnung', 'app/{d}/home/suggest:paper', 'app/{d}/home/doc:p2/folder:p2'],
  omni: ['app/{d}/home', 'app/{d}/tasks', 'app/{d}/mail', 'kit/{d}/home', 'app/{d}/mail/mail:m2', 'app/{d}/mail/mail:m3', 'app/{d}/home/suggest:omni', 'app/{d}/home/day:heute', 'app/{d}/fokus', 'app/{d}/agents', 'app/{d}/mail/card:c1', 'app/{d}/agents/run:r1', 'app/{d}/agents/agent:planner'],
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
  { name: 'chromium 390 Mehr Kontrast', browser: 'chromium', ctx: { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, contrast: 'more' }, device: 'phone', min: 44, themes: ['a', 'b', 'c', 'd', 'e', 'f'] },
];

/* Parallel: jede Aufgabe (Konfiguration × Richtung × App bzw. Interaktion) läuft in eigenem Browser-Kontext.
   Funde landen über AsyncLocalStorage bei ihrer Aufgabe und werden in fester Aufgaben-Reihenfolge ausgegeben. */
const { AsyncLocalStorage } = require('async_hooks');
const ALS = new AsyncLocalStorage();
const findings = [];
const add = (cfg, where, msg) => (ALS.getStore() || findings).push(`[${cfg}] ${where}: ${msg}`);
const argVal = (k) => (process.argv.find((a) => a.startsWith(`--${k}=`)) || '').slice(k.length + 3);
const JOBS = Math.max(1, Number(argVal('jobs')) || Math.min(12, Math.floor(require('os').cpus().length / 2)));
const SHARD = argVal('shard') ? argVal('shard').split('/').map(Number) : null; /* i/n: nur jede n-te Aufgabe ab i */
const browsers = {};
const browserFor = (type) => (browsers[type] ||= pw[type].launch());
async function openPage(type, ctxOpts, inits = []) {
  const browser = await browserFor(type);
  const ctx = await browser.newContext(typeof ctxOpts === 'string' ? pw.devices[ctxOpts] : ctxOpts);
  for (const fn of inits) await fn(ctx);
  const page = await ctx.newPage();
  const errs = [];
  page.on('console', (m) => { if (['error', 'warning'].includes(m.type())) errs.push(m.text()); });
  page.on('pageerror', (e) => errs.push(String(e)));
  return { browser, ctx, page, errs };
}
/* Statt fester Pause: Schriften geladen, keine endliche Animation oder Transition läuft, Scrollstände 3 Frames ruhig.
   Scroll-getriebene und endlose Animationen zählen nicht. min: Mindestzeit (z. B. Sheet, das per Timer aufgeht). */
async function settle(page, min = 0) {
  await page.evaluate(async (minMs) => {
    await document.fonts.ready;
    const t0 = performance.now(); let last = '', stable = 0;
    while (performance.now() - t0 < 2500) {
      await new Promise((r) => requestAnimationFrame(r));
      const busy = document.getAnimations().some((a) => a.playState === 'running' && (!a.timeline || a.timeline === document.timeline) && a.effect && a.effect.getTiming().iterations !== Infinity);
      const pos = [scrollY, ...[...document.querySelectorAll('.cs-sheet-layer, [data-scroll]')].map((e) => e.scrollTop)].join(',');
      stable = !busy && pos === last ? stable + 1 : 0; last = pos;
      if (stable >= 3 && performance.now() - t0 >= minMs) return;
    }
  }, min);
}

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
  document.querySelectorAll('.cs-row__value, .cs-row__meta, .cs-stat__value, .cs-kv__value, .cs-hero__amount, .cs-tab__label, .cs-chip__pill, .cs-btn span, .cs-back span, .cs-section__side, .cs-dayhead__sum, .cs-legend__value, .mk-dir span, .mk-cur span').forEach((el) => {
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
  /* Höchstens eine sichtbare Hauptaktion pro Ansicht (Sheets ausgenommen) */
  const prim = [...document.querySelectorAll('.cs-page.is-top .cs-btn--primary, .cs-page.is-top .cs-btn--ink')].filter(vis);
  if (prim.length > 1) out.push(`${prim.length} Hauptaktionen sichtbar: ${prim.map((b) => b.textContent.trim().slice(0, 20)).join(', ')}`);
  if (innerWidth < 760 && document.getElementById('mk')) {
    const top = document.querySelector('.cs-page.is-top .cs-topbar');
    if (top && parseFloat(getComputedStyle(top).paddingTop) > 0) out.push('Kopfleiste trägt Safe-Area-Polster unter der Entwurfs-Leiste');
  }
  return out;
}

async function axe(page) {
  if (!(await page.evaluate(() => !!window.axe))) await page.addScriptTag({ content: AXE });
  return page.evaluate(async () => {
    const r = await window.axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] }, resultTypes: ['violations'] });
    /* target-size: Ziele, die gerade unter einer festen Leiste durchscrollen, sind kein Befund */
    const bars = [...document.querySelectorAll('.cs-page.is-top > .cs-footer, .cs-page.is-top > .cs-topbar, .cs-tabbar')].map((b) => b.getBoundingClientRect()).filter((r) => r.height);
    const under = (sel) => { const e = document.querySelector(sel); if (!e) return false; const r = e.getBoundingClientRect(); return bars.some((b) => r.bottom > b.top && r.top < b.bottom && r.right > b.left && r.left < b.right); };
    return r.violations.map((v) => ({ ...v, nodes: v.id === 'target-size' ? v.nodes.filter((n) => !under(n.target.join(' '))) : v.nodes })).filter((v) => v.nodes.length)
      .map((v) => `${v.id} (${v.impact}): ${v.nodes.slice(0, 3).map((n) => n.target.join(' ')).join(' | ')}`);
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
  const { fk, rowTitle } = await page.evaluate(() => { const a = document.querySelector('.cs-page.is-top .cs-results a.cs-row'); const t = a.querySelector('.cs-row__title').cloneNode(true); t.querySelectorAll('.cs-sr, [aria-hidden="true"]').forEach((x) => x.remove()); return { fk: a.getAttribute('data-fk'), rowTitle: t.textContent.trim() }; });
  await page.click(`.cs-page.is-top [data-fk="${fk}"]`); await wait(page, 700);
  let f = await focusInfo(page);
  if (f.tag !== 'H1') add(cfg.name, where('Push'), `Fokus nach Push auf ${f.tag} statt h1`);
  if (!(await route())) add(cfg.name, where('Push'), 'Route nicht im Hash');
  const title = await page.title();
  if (!rowTitle || !title.startsWith(rowTitle.slice(0, 12))) add(cfg.name, where('Push'), `document.title nicht gesetzt (${title}, Zeile ${rowTitle})`);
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
  /* sichtbarer aktiver Reiter (Finance blendet „Buchungen“ in der Leiste aus; dann der Reiter der Seitenleiste oder Mehr) */
  await page.evaluate(() => { const t = [...document.querySelectorAll('.cs-tab[aria-current="page"], .cs-sidenav [aria-current="page"]')].find((x) => x.getClientRects().length && getComputedStyle(x).visibility !== 'hidden'); (t || document.querySelector('.cs-tab[aria-current="page"]')).click(); }); await wait(page, 750);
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
  if (mn.danger) add(cfg.name, where('Kontextmenü'), 'Ausblenden ist rot (Rot nur für Destruktives)');
  (await axe(page)).forEach((v) => add(cfg.name, where('Kontextmenü offen'), 'axe ' + v));
  await page.keyboard.press('Escape'); await wait(page, 400);
  f = await focusInfo(page);
  if (f.fk !== 'booking:2') add(cfg.name, where('Kontextmenü'), `Fokus nach Esc auf ${f.fk}`);
  await page.focus('.cs-page.is-top [data-fk="booking:2"]'); await page.keyboard.press('Shift+F10'); await wait(page, 300);
  if (await page.evaluate(() => document.querySelector('.cs-menu-layer').hidden)) add(cfg.name, where('Kontextmenü'), 'Shift+F10 öffnet nicht');
  await page.keyboard.press('End'); await page.keyboard.press('Enter'); await wait(page, 700);
  if (!(await page.evaluate(() => { const li = document.querySelector('.cs-page.is-top [data-fk="booking:2"]')?.closest('li'); return !li || li.hidden; }))) add(cfg.name, where('Kontextmenü'), 'Ausblenden klappt Zeile nicht ein');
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

/* ================= Runde 4: Prototypen ================= */
const PROTO_VIEWS = {
  paper: ['home', 'list', 'due', 'home/doc:p1', 'home/doc:p2', 'home/suggest:paper', 'home/doc:p2/folder:p2', 'home/kind:Rechnung'],
  finance: ['home', 'list', 'goals', 'list/booking:1', 'home/account:depot', 'goals/goal:g2', 'home/suggest:finance', 'home/profil', 'monat', 'vermoegen', 'ausgaben', 'vermoegen/analyse:depot', 'home/pending:all'],
  omni: ['home', 'tasks', 'mail', 'mail/mail:m2', 'home/suggest:omni', 'home/day:heute', 'fokus', 'agents', 'mail/card:c1', 'agents/run:r1', 'agents/agent:planner'],
};
const phone = (w, h) => ({ viewport: { width: w, height: h }, deviceScaleFactor: 3, isMobile: true, hasTouch: true });
const PROTO_CONFIGS = [
  { name: 'proto chromium 320×568', browser: 'chromium', ctx: phone(320, 568), min: 44 },
  { name: 'proto chromium 375×667', browser: 'chromium', ctx: phone(375, 667), min: 44 },
  { name: 'proto chromium 390×844', browser: 'chromium', ctx: phone(390, 844), min: 44, interact: true },
  { name: 'proto chromium 402×874 (17 Pro)', browser: 'chromium', ctx: phone(402, 874), min: 44, corner: true },
  { name: 'proto chromium 430×932', browser: 'chromium', ctx: phone(430, 932), min: 44 },
  { name: 'proto chromium 440×956 (Pro Max)', browser: 'chromium', ctx: phone(440, 956), min: 44, corner: true },
  { name: 'proto chromium 844×390 Querformat, Insel links', browser: 'chromium', ctx: phone(844, 390), min: 44, side: { left: 59, right: 0 } },
  { name: 'proto chromium 932×430 Querformat, Insel rechts', browser: 'chromium', ctx: phone(932, 430), min: 44, side: { left: 0, right: 59 } },
  { name: 'proto chromium 1440 Desktop', browser: 'chromium', ctx: { viewport: { width: 1440, height: 900 } }, min: 24 },
  { name: 'proto webkit iPhone 15', browser: 'webkit', ctx: 'iPhone 15', min: 44, interact: true },
];
/* Eckbereich: kein sichtbarer Text und kein Tap-Ziel schneidet den Kreisbogen der Display-Ecken (Radius R) plus Puffer */
function cornerCheck({ R, buf }) {
  const out = [], W = innerWidth, H = innerHeight;
  const vis = (el) => { if (el.closest('[inert], [hidden], [aria-hidden="true"], .cs-sr')) return false; const cs = getComputedStyle(el); if (cs.visibility === 'hidden' || cs.display === 'none' || parseFloat(cs.opacity) === 0) return false; const r = el.getBoundingClientRect(); return r.width > 1 && r.height > 1; };
  const textEls = [...document.querySelectorAll('#app *')].filter((el) => [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()));
  const taps = [...document.querySelectorAll('#app a[href], #app button, #app input, #app [role="checkbox"]')];
  for (const el of new Set([...textEls, ...taps])) {
    if (!vis(el)) continue;
    const r = el.getBoundingClientRect();
    if (r.bottom <= 0 || r.top >= H || r.right <= 0 || r.left >= W) continue;
    const corners = [[Math.max(r.left, 0), Math.max(r.top, 0), R, R], [Math.min(r.right, W), Math.max(r.top, 0), W - R, R], [Math.max(r.left, 0), Math.min(r.bottom, H), R, H - R], [Math.min(r.right, W), Math.min(r.bottom, H), W - R, H - R]];
    for (const [x, y, cx, cy] of corners) {
      const inSquare = (cx === R ? x < R : x > W - R) && (cy === R ? y < R : y > H - R);
      if (!inSquare || Math.hypot(x - cx, y - cy) <= R - buf) continue;
      const px = Math.min(Math.max(x, r.left + 1, 0), r.right - 1, W - 1), py = Math.min(Math.max(y, r.top + 1, 0), r.bottom - 1, H - 1);
      const hit = document.elementFromPoint(px, py);
      if (hit && !el.contains(hit)) continue; /* verdeckt (Inhalt unter der Tab-Leiste, Band am unteren Sheet-Rand) */
      out.push(`Eckbereich: „${(el.getAttribute('aria-label') || el.textContent || el.className).trim().slice(0, 30)}“ bei ${Math.round(x)},${Math.round(y)}`);
      break;
    }
  }
  return out;
}
/* Querformat: kein sichtbarer Text und kein Tap-Ziel im Streifen der Kamera-Insel */
function sideCheck({ left, right }) {
  const out = [], W = innerWidth;
  const vis = (el) => { if (el.closest('[inert], [hidden], [aria-hidden="true"], .cs-sr, .cs-skip')) return false; const cs = getComputedStyle(el); if (cs.visibility === 'hidden' || cs.display === 'none' || parseFloat(cs.opacity) === 0) return false; const r = el.getBoundingClientRect(); return r.width > 1 && r.height > 1 && r.bottom > 0 && r.top < innerHeight; };
  const els = [...document.querySelectorAll('#app *')].filter((el) => [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()) || el.matches('a[href], button, input, svg.cs-i'));
  for (const el of els) {
    if (!vis(el) || el.closest('.cs-chips, .cs-previews')) continue; /* waagrechte Scroller dürfen anschneiden */
    const r = el.getBoundingClientRect();
    if ((left && r.left < left - 0.5 && r.right > 0) || (right && r.right > W - right + 0.5 && r.left < W)) {
      const hit = document.elementFromPoint(Math.min(Math.max(r.left + 1, 0), W - 1), Math.min(Math.max(r.top + r.height / 2, 0), innerHeight - 1));
      if (hit && !el.contains(hit) && !hit.contains(el)) continue;
      out.push(`Querformat: „${(el.getAttribute('aria-label') || el.textContent || el.tagName).trim().slice(0, 30)}“ im Insel-Streifen (x ${Math.round(r.left)}–${Math.round(r.right)})`);
      if (out.length > 4) break;
    }
  }
  return out;
}
async function axeMain(page) {
  return page.evaluate(async () => { const r = await window.axe.run(document, { runOnly: { type: 'rule', values: ['landmark-one-main'] } }); return r.violations.length === 0; });
}
const protoInits = (cfg) => [
  (ctx) => farbeInit(ctx, FARBE),
  /* Safe Area wie am iPhone (Insel oben, Home-Indikator unten); Playwright kennt env(safe-area-inset-*) nicht */
  async (ctx) => { if (cfg.corner) await ctx.addInitScript(() => document.addEventListener('DOMContentLoaded', () => document.documentElement.style.cssText += ';--cs-frame-top:62px;--cs-frame-bottom:34px')); },
  async (ctx) => { if (cfg.side) await ctx.addInitScript((sd) => document.addEventListener('DOMContentLoaded', () => document.documentElement.style.cssText += `;--cs-frame-left:${sd.left}px;--cs-frame-right:${sd.right}px;--cs-frame-bottom:21px`), cfg.side); },
];
async function protoViews(cfg, theme, app) {
  const { ctx, page, errs } = await openPage(cfg.browser, cfg.ctx, protoInits(cfg));
  let n = 0;
  for (const v of [...PROTO_VIEWS[app], '?more']) {
    const url = v === '?more' ? `${BASE}${theme}/index.html?open=more#${app}/home` : `${BASE}${theme}/index.html#${app}/${v}`;
    const where = `${theme}/ ${app}/${v}`;
    await page.goto('about:blank'); await page.goto(url); await settle(page, v === '?more' ? 250 : 0);
    const issues = await page.evaluate(pageChecks, cfg.min);
    issues.filter((i) => !(v === '?more' && /geschlossene Ebene|erreichbare h1/.test(i))).forEach((i) => add(cfg.name, where, i));
    if (v === '?more' && (await page.evaluate(() => document.querySelector('.cs-sheet-layer[data-kind="more"]').hidden))) add(cfg.name, where, 'Mehr-Sheet öffnet nicht');
    if (cfg.corner) (await page.evaluate(cornerCheck, { R: 62, buf: 8 })).forEach((i) => add(cfg.name, where, i));
    if (cfg.side) (await page.evaluate(sideCheck, cfg.side)).forEach((i) => add(cfg.name, where, i));
    (await page.evaluate(layoutChecks)).forEach((i) => add(cfg.name, where, 'Layout: ' + i));
    (await axe(page)).forEach((x) => add(cfg.name, where, 'axe ' + x));
    if (!(await axeMain(page))) add(cfg.name, where, 'axe landmark-one-main: kein main');
    errs.splice(0).forEach((e) => add(cfg.name, where, 'Console: ' + e));
    n++;
  }
  await ctx.close();
  return n;
}
async function protoGegen(cfg) {
  const { ctx, page } = await openPage(cfg.browser, cfg.ctx, protoInits(cfg));
  if (cfg.side) {
    /* Gegenprobe Querformat: ohne Safe-Area-Rand muss die Prüfung anschlagen */
    await page.goto('about:blank'); await page.goto(`${BASE}a/index.html#finance/list`); await settle(page);
    await page.addStyleTag({ content: '.cs-scroll,.cs-topbar__inner{margin-left:0!important;margin-right:0!important}.cs-tabbar{padding-left:0!important;padding-right:0!important}.cs-sidenav{padding-left:8px!important}.cs-main{margin-left:248px!important}' });
    if (!(await page.evaluate(sideCheck, cfg.side)).length) add(cfg.name, 'Querformat', 'Gegenprobe: Prüfung schlägt nicht an');
  }
  if (cfg.corner) {
    /* Gegenprobe: ohne Seitenabstand in der Tab-Leiste und mit Sheet an der Kante muss die Prüfung anschlagen */
    await page.goto('about:blank'); await page.goto(`${BASE}a/index.html#paper/home`); await settle(page);
    await page.addStyleTag({ content: '.cs-tabbar{padding-left:0!important;padding-right:0!important}' });
    if (!(await page.evaluate(cornerCheck, { R: 62, buf: 8 })).some((i) => /Eingang|Start/.test(i))) add(cfg.name, 'cornerSafe', 'Gegenprobe Tab-Leiste: Prüfung schlägt nicht an');
    await page.goto('about:blank'); await page.goto(`${BASE}a/index.html?open=more#paper/home`); await settle(page, 250);
    await page.addStyleTag({ content: '.cs-sheet::after{display:none!important}' });
    if (!(await page.evaluate(cornerCheck, { R: 62, buf: 8 })).length) add(cfg.name, 'cornerSafe', 'Gegenprobe Sheet ohne Band: Prüfung schlägt nicht an');
  }
  await ctx.close();
  return 0;
}
async function protoInteract(cfg, theme) {
  const { ctx, page, errs } = await openPage(cfg.browser, cfg.ctx, protoInits(cfg));
  await protoInteractions(page, cfg, theme); errs.splice(0).forEach((e) => add(cfg.name, `${theme} Proto-Interaktion`, 'Console: ' + e));
  await ctx.close();
  return 0;
}
async function protoExtra(cfg) {
  const { browser, ctx, page, errs } = await openPage(cfg.browser, cfg.ctx, protoInits(cfg));
  await fullscreenJumps(page, cfg, errs); await protoReducedMotion(browser, cfg);
  await ctx.close();
  return 0;
}
async function protoInteractions(page, cfg, theme) {
  const where = (s) => `${theme} Proto ${s}`;
  const go = async (h, q = '') => { await page.goto('about:blank'); await page.goto(`${BASE}${theme}/index.html${q}#${h}`); await wait(page, 350); };
  const hash = () => page.evaluate(() => location.hash);
  /* Body-Scroll: Push friert die Liste ein, Zurück stellt den Scrollstand wieder her */
  await go('paper/list');
  const docH = await page.evaluate(() => document.documentElement.scrollHeight > innerHeight);
  if (!docH) add(cfg.name, where('Body-Scroll'), 'Dokument scrollt nicht (innerer Scroll-Container?)');
  await page.evaluate(() => scrollTo(0, 260)); await wait(page, 200);
  const y0 = await page.evaluate(() => Math.round(scrollY));
  const fk = await page.evaluate(() => { const els = [...document.querySelectorAll('.cs-page.is-top .cs-results a.cs-row')]; const a = els.find((x) => x.getBoundingClientRect().top > 160 && x.getBoundingClientRect().bottom < innerHeight - 120); return a.getAttribute('data-fk'); });
  await page.click(`.cs-page.is-top [data-fk="${fk}"]`); await wait(page, 700);
  if (!/^#paper\/list\/doc:/.test(await hash())) add(cfg.name, where('Push'), `Hash ${await hash()}`);
  const st = await page.evaluate(() => ({ y: scrollY, frozen: document.querySelectorAll('.cs-page.is-frozen').length, h1: document.activeElement.tagName }));
  if (st.y > 2 || st.frozen !== 1 || st.h1 !== 'H1') add(cfg.name, where('Push'), JSON.stringify(st));
  await page.keyboard.press('Escape'); await wait(page, 700);
  const back = await page.evaluate(() => ({ y: Math.round(scrollY), frozen: document.querySelectorAll('.cs-page.is-frozen').length, fk: document.activeElement.getAttribute('data-fk') }));
  if (Math.abs(back.y - y0) > 4 || back.frozen) add(cfg.name, where('Pop'), `Scrollstand nicht wiederhergestellt ${JSON.stringify(back)}`);
  if (back.fk !== fk) add(cfg.name, where('Pop'), `Fokus auf ${back.fk} statt ${fk}`);
  /* Browser-Zurück und System-Randgeste (hasUAVisualTransition): sofort, ohne eigene Animation */
  await page.click(`.cs-page.is-top [data-fk="${fk}"]`); await wait(page, 700);
  await page.evaluate(() => { Object.defineProperty(PopStateEvent.prototype, 'hasUAVisualTransition', { configurable: true, get: () => true }); history.back(); }); await wait(page, 60);
  if ((await page.evaluate(() => document.querySelectorAll('.cs-page').length)) !== 1) add(cfg.name, where('Systemgeste'), 'eigene Animation trotz hasUAVisualTransition');
  await page.evaluate(() => { delete PopStateEvent.prototype.hasUAVisualTransition; });
  /* Keine eigene Randgeste im Prototyp */
  await page.click(`.cs-page.is-top [data-fk="${fk}"]`); await wait(page, 700);
  await page.mouse.move(4, 400); await page.mouse.down(); for (let i = 1; i <= 12; i++) { await page.mouse.move(4 + i * 25, 400); await wait(page, 16); } await page.mouse.up(); await wait(page, 700);
  if ((await page.evaluate(() => document.querySelectorAll('.cs-page').length)) !== 2) add(cfg.name, where('Randgeste'), 'eigene Randgeste aktiv (gehört dem System)');
  /* Momentum: Push direkt nach dem Scrollen ohne Übergang */
  await go('paper/list');
  await page.evaluate((k) => { scrollTo(0, 120); dispatchEvent(new Event('scroll')); document.querySelector(`.cs-page.is-top [data-fk="${k}"]`).click(); }, fk); await wait(page, 40);
  if (await page.evaluate(() => Math.abs(document.querySelector('.cs-page.is-top').getBoundingClientRect().left) > 2)) add(cfg.name, where('Momentum'), 'Übergang startet während des Nachrollens');
  /* Large Title (Richtung C): klappt per Scroll in die Leiste */
  if (theme === 'c') {
    await go('finance/home'); await page.evaluate(() => scrollTo(0, 140)); await wait(page, 300);
    if (await page.evaluate(() => parseFloat(getComputedStyle(document.querySelector('.cs-page.is-top .cs-topbar__inner')).opacity) < 0.9)) add(cfg.name, where('Large Title'), 'kompakter Titel erscheint beim Scrollen nicht');
  }
  /* Snap-Sheet: öffnet auf 50 %, nach unten geschoben schließt es, Fokus zurück auf Mehr */
  await go('paper/home');
  await page.click('[data-action="more"]'); await wait(page, 900);
  /* Runde 9 Korrektur: das Mehr-Sheet öffnet in der grossen Stufe (Kacheln und App-Bereich darunter sichtbar, Oberkante im oberen Viertel) */
  const sh = await page.evaluate(() => { const L = document.querySelector('.cs-sheet-layer[data-kind="more"]'); const t = L.querySelector('.cs-tiles > li'); return { snap: L.classList.contains('cs-sheet-layer--snap'), top: Math.round(L.querySelector('.cs-sheet').getBoundingClientRect().top), tiles: Math.round(t.getBoundingClientRect().bottom), h: innerHeight, focusIn: !!document.activeElement.closest('.cs-sheet') }; });
  if (!sh.snap || sh.top > sh.h * 0.25 || sh.tiles > sh.h - 8 || !sh.focusIn) add(cfg.name, where('Sheet'), JSON.stringify(sh));
  await page.evaluate(() => document.querySelector('.cs-sheet-layer[data-kind="more"]').scrollTo({ top: 0 })); await wait(page, 900);
  const closed = await page.evaluate(() => ({ hidden: document.querySelector('.cs-sheet-layer[data-kind="more"]').hidden, fk: document.activeElement.getAttribute('data-fk') }));
  if (!closed.hidden || closed.fk !== 'tab:more') add(cfg.name, where('Sheet'), `nach unten geschoben: ${JSON.stringify(closed)}`);
  /* App wechseln im Mehr-Sheet */
  await page.click('[data-action="more"]'); await wait(page, 900);
  await page.click('.cs-sheet [data-fk="proto:app:finance"]'); await wait(page, 500);
  if ((await hash()) !== '#finance/home') add(cfg.name, where('App wechseln'), await hash());
  /* Richtung wechseln behält App und Sicht */
  await go('paper/home/doc:p2');
  await page.click('[data-action="more"]'); await wait(page, 900);
  const other = theme === 'a' ? 'b' : 'a';
  await Promise.all([page.waitForNavigation(), page.click(`.cs-sheet [data-fk="proto:dir:${other}"]`)]); await wait(page, 400);
  const u = new globalThis.URL(page.url());
  if (!u.pathname.endsWith(`/${other}/index.html`) || u.hash !== '#paper/home/doc:p2') add(cfg.name, where('Richtung wechseln'), page.url());
  /* Zurück zum Vergleich */
  await go('paper/home'); await page.click('[data-action="more"]'); await wait(page, 900);
  await Promise.all([page.waitForNavigation(), page.click('.cs-sheet [data-fk="proto:back"]')]); await wait(page, 300);
  if (!/\/designsprache\/index\.html$/.test(new globalThis.URL(page.url()).pathname)) add(cfg.name, where('Zurück'), page.url());
  /* Omni: Wischen links löscht, rechts erledigt; Kontextmenü als zweiter Weg */
  await go('omni/tasks');
  const swipe = async (k, dx) => { const r = await page.evaluate((kk) => { const el = document.querySelector(`.cs-page.is-top [data-fk="${kk}"]`); el.scrollIntoView({ block: 'center' }); const e = el.getBoundingClientRect(); return { x: e.left + e.width / 2, y: e.top + e.height / 2 }; }, k); await page.mouse.move(r.x, r.y); await page.mouse.down(); for (let i = 1; i <= 10; i++) { await page.mouse.move(r.x + dx * i / 10, r.y); await wait(page, 16); } await page.mouse.up(); await wait(page, 600); };
  await swipe('task:t5', 260);
  if ((await page.getAttribute('[data-fk="task:t5"]', 'aria-checked')) !== 'true') add(cfg.name, where('Wischen'), 'nach rechts wischen erledigt nicht');
  const vw = await page.evaluate(() => innerWidth);
  await swipe('task:t6', -vw * 0.75);
  if (await page.evaluate(() => { const li = document.querySelector('.cs-page.is-top li[data-id="task:t6"]'); return li && !li.hidden; })) add(cfg.name, where('Wischen'), 'weit nach links wischen löscht nicht');
  if (!(await page.evaluate(() => document.querySelector('.cs-toast').classList.contains('is-on')))) add(cfg.name, where('Wischen'), 'kein Toast mit Widerrufen');
  /* Paper: Ablegen-Moment, zurück im Eingang ist die Kachel weg */
  await go('paper/home');
  await page.click('[data-fk="preview:p2"]'); await wait(page, 700);
  await page.click('[data-fk="btn:file-doc"]'); await wait(page, 300);
  if (!(await page.$('.cs-page.is-top .is-stamped .cs-stamp'))) add(cfg.name, where('Ablegen'), 'kein Stempel');
  await wait(page, 1400);
  const fil = await page.evaluate(() => ({ h: location.hash, tile: !!document.querySelector('.cs-page.is-top .cs-previews [data-fk="preview:p2"]'), toast: document.querySelector('.cs-toast__msg').textContent, focus: document.activeElement !== document.body }));
  if (fil.h !== '#paper/home' || !/Abgelegt/.test(fil.toast) || !fil.focus) add(cfg.name, where('Ablegen'), JSON.stringify(fil));
  /* Finance: Kategorie im Sheet */
  await go('finance/list/booking:1');
  await page.click('.cs-page.is-top [data-action="cat-sheet"]'); await wait(page, 900);
  (await axe(page)).forEach((x) => add(cfg.name, where('Kategorie-Sheet'), 'axe ' + x));
  await page.click('[data-fk="pick:mobil"]'); await wait(page, 700);
  if (!/Mobilität/.test(await page.textContent('.cs-page.is-top .cs-kv'))) add(cfg.name, where('Kategorie-Sheet'), 'Kategorie nicht übernommen');
  /* Schnelles Zurück/Vor ohne Pause: nie eine leere Seite */
  await go('paper/list');
  await page.click('.cs-page.is-top .cs-results a.cs-row'); await wait(page, 650);
  await page.click('.cs-page.is-top [data-push^="folder:"]'); await wait(page, 650);
  for (const step of ['goBack', 'goForward', 'goBack', 'goBack', 'goForward']) await page[step]({ waitUntil: 'commit' }).catch(() => {});
  await wait(page, 900);
  const fast = await page.evaluate(() => { const t = document.querySelector('.cs-page.is-top'); const depth = location.hash.split('/').length - 2; return { top: !!t, buried: t?.classList.contains('is-buried'), off: t?.classList.contains('is-offscreen'), h1: !!t?.querySelector('h1'), pages: document.querySelectorAll('.cs-page').length, depth, vis: t ? getComputedStyle(t).visibility : '' }; });
  if (!fast.top || fast.buried || fast.off || !fast.h1 || fast.vis === 'hidden' || fast.pages !== fast.depth + 1) add(cfg.name, where('Zurück/Vor'), `leere oder falsche Seite ${JSON.stringify(fast)}`);
  /* Omni: Löschen zählt neu (Kopf, Chip „Alle“, Abschnitt) */
  await go('omni/tasks');
  const cnt = () => page.evaluate(() => ({ head: document.querySelector('.cs-page.is-top .cs-count')?.textContent.replace(/\D/g, ''), all: document.querySelector('.cs-page.is-top [data-fk="chip:all"]')?.textContent.replace(/\D/g, ''), rows: document.querySelectorAll('.cs-page.is-top li.cs-li--swipe:not([hidden])').length }));
  const c0 = await cnt();
  await page.click('.cs-page.is-top [data-fk="task:t7"]', { button: 'right' }).catch(() => {}); await wait(page, 450);
  const del = await page.$('.cs-menu__item--danger');
  if (del) { await del.click(); await wait(page, 900); }
  const c1 = await cnt();
  if (!del || +c1.head !== +c0.head - 1 || +c1.all !== +c0.all - 1 || c1.rows !== c0.rows - 1) add(cfg.name, where('Löschen zählt'), `${JSON.stringify(c0)} → ${JSON.stringify(c1)}`);
  /* Paper: Kopfzahl passt zu den Karten */
  await go('paper/home');
  const pc = await page.evaluate(() => { const s = [...document.querySelectorAll('.cs-page.is-top .cs-section')].find((x) => /eingegangen/.test(x.textContent)); return { side: parseInt(s?.querySelector('.cs-section__side')?.textContent || '0', 10), cards: document.querySelectorAll('.cs-page.is-top .cs-previews > li').length }; });
  if (pc.side !== pc.cards) add(cfg.name, where('Paper-Karten'), JSON.stringify(pc));
  /* Paper-Detail: Löschen nicht neben der Hauptaktion */
  await go('paper/home/doc:p2');
  const dz = await page.evaluate(() => { const z = document.querySelector('.cs-page.is-top .cs-danger-zone'); const f = document.querySelector('.cs-page.is-top .cs-footer'); return { zone: !!z, quietNearFooter: !!document.querySelector('.cs-page.is-top .cs-btn--danger-quiet') }; });
  if (!dz.zone || dz.quietNearFooter) add(cfg.name, where('Löschen'), JSON.stringify(dz));
  /* Mehr-Sheet: Fokus auf der Überschrift, kein Fokusring um den Dialog */
  await go('paper/home', '?open=more'); await wait(page, 700);
  const sf = await page.evaluate(() => ({ id: document.activeElement?.id, ring: getComputedStyle(document.querySelector('.cs-sheet')).outlineStyle }));
  if (sf.id !== 'cs-sheet-title') add(cfg.name, where('Sheet-Fokus'), JSON.stringify(sf));
  /* Geld: Bestätigung mit neutraler Hauptaktion */
  await go('paper/home/suggest:paper');
  await page.click('[data-fk="btn:sg-ok:ps3"]'); await wait(page, 900);
  if (!(await page.$('.cs-sheet-layer[data-kind="confirm"] .cs-btn--strong'))) add(cfg.name, where('Geld'), 'Bestätigung nicht mit neutraler Hauptaktion');
}
/* Vollbild: aus Entwurf und Vergleich auf dieselbe Route im Prototyp */
async function fullscreenJumps(page, cfg, errs) {
  const routes = { paper: 'home/doc:p2', finance: 'list/booking:1', omni: 'mail/mail:m2' };
  for (const t of QUICK ? ['a'] : THEMES) for (const [app, r] of Object.entries(routes)) {
    const tab = r.split('/')[0];
    await page.goto('about:blank'); await page.goto(`${URL}#${t}/${app}/app/phone/${r}`); await wait(page, 400);
    await Promise.all([page.waitForNavigation(), page.click('#mkFull')]); await wait(page, 400);
    const u = new globalThis.URL(page.url());
    const ok = u.pathname.endsWith(`/${t}/index.html`) && u.hash === `#${app}/${r}` && (await page.evaluate(() => document.querySelectorAll('.cs-page').length)) === 2 && !(await page.$('#mk'));
    if (!ok) add(cfg.name, `Vollbild ${t}/${app}`, `Route nicht erhalten: ${page.url()}`);
    if (tab && !ok) continue;
  }
  await page.goto('about:blank'); await page.goto(`${BASE}index.html`); await wait(page, 600);
  (await page.evaluate(pageChecksCompare)).forEach((i) => add(cfg.name, 'Vergleich', i));
  (await axe(page)).forEach((x) => add(cfg.name, 'Vergleich', 'axe ' + x));
  /* Gegenprobe: eine Live-Pille unten rechts auf dem Handybild muss anschlagen */
  const g = await page.evaluate((fn) => { const ph = document.querySelector('#vgMatrix .vg-phone'); const pill = document.createElement('span'); pill.className = 'gegenprobe-pille'; pill.style.cssText = 'position:absolute;right:10px;bottom:10px;width:60px;height:32px;background:#000'; ph.append(pill); const hits = (0, eval)(`(${fn})`)(); pill.remove(); return hits; }, pageChecksCompare.toString());
  if (!g.some((h) => h.includes('gegenprobe-pille'))) add(cfg.name, 'Vergleich', 'Gegenprobe Tab-Leiste schlägt nicht an');
  if (!(await axeMain(page))) add(cfg.name, 'Vergleich', 'axe landmark-one-main: kein main');
  await page.click('[data-view="detail"]'); await wait(page, 300);
  const narrow = await page.evaluate(() => matchMedia('(max-width: 720px)').matches);
  if (narrow) { await page.click('#vgApps [data-app="finance"]'); await wait(page, 200); }
  const sel = narrow ? '.vg-snap__item:nth-child(2) .vg-phone__open' : '.vg-table tbody tr:nth-child(2) td:nth-child(3) .vg-phone__open';
  /* Ein Live-Prototyp gleichzeitig */
  const shots = narrow ? ['.vg-snap__item:nth-child(1) .vg-live', '.vg-snap__item:nth-child(2) .vg-shot'] : ['.vg-table tbody tr:nth-child(1) td:nth-child(2) .vg-live', '.vg-table tbody tr:nth-child(3) td:nth-child(4) .vg-shot'];
  for (const s of shots) { await page.click(s); await wait(page, 300); }
  const nIf = await page.evaluate(() => document.querySelectorAll('#vgMatrix iframe').length);
  if (nIf !== 1) add(cfg.name, 'Vergleich', `${nIf} Live-Prototypen gleichzeitig`);
  await page.click('[data-view="detail"]'); await wait(page, 300);
  if (narrow) { await page.click('#vgApps [data-app="finance"]'); await wait(page, 200); }
  const href = await page.getAttribute(sel, 'href');
  if (href !== 'b/index.html#finance/list/booking:1') add(cfg.name, 'Vergleich', `Vollbild-Link ${href}`);
  const lay = await page.evaluate(() => { const c = [...document.querySelectorAll('.vg-card')].map((x) => x.getBoundingClientRect()); const b = [...document.querySelectorAll('.vg-card .vg-btn')].map((x) => Math.round(x.getBoundingClientRect().top)); const row = c.length && c.every((r) => Math.abs(r.top - c[0].top) < 2); return { row, heights: c.map((r) => Math.round(r.height)), btn: b, qr: [...document.querySelectorAll('.vg-qr')].some((q) => q.getBoundingClientRect().width > 0) }; });
  if (lay.row && (new Set(lay.heights).size > 1 || new Set(lay.btn).size > 1)) add(cfg.name, 'Vergleich', `Karten nicht gleich hoch oder Knöpfe nicht auf einer Linie ${JSON.stringify(lay)}`);
  if (narrow && lay.qr) add(cfg.name, 'Vergleich', 'QR-Codes unter 720 px sichtbar');
  await Promise.all([page.waitForNavigation(), page.click(sel)]); await wait(page, 400);
  if ((await page.evaluate(() => document.querySelectorAll('.cs-page').length)) !== 2) add(cfg.name, 'Vergleich', 'Vollbild öffnet nicht die Detailsicht');
  errs.splice(0).forEach((e) => add(cfg.name, 'Vollbild/Vergleich', 'Console: ' + e));
}
function pageChecksCompare() {
  const out = [];
  if (document.documentElement.scrollWidth > innerWidth + 1) out.push(`Seite breiter als Fenster (${document.documentElement.scrollWidth})`);
  document.querySelectorAll('a[href], button').forEach((el) => { if (el.closest('p, li') && getComputedStyle(el).display === 'inline') return; /* Links im Fließtext */ const r = el.getBoundingClientRect(); if (r.width && (r.height < 43.5 || r.width < 43.5)) out.push(`Tap-Ziel ${Math.round(r.width)}×${Math.round(r.height)}: ${el.textContent.trim().slice(0, 30)}`); });
  if (document.querySelectorAll('h1').length !== 1) out.push('nicht genau eine h1');
  /* Matrix-Kacheln: nichts liegt über der Tab-Leiste im Handybild (unterste 83 von 844 px: 49 Leiste + 34 Home-Indikator),
     und jedes Bild ist geladen (keine leere Kachel) */
  for (const ph of document.querySelectorAll('#vgMatrix .vg-phone')) {
    const r = ph.getBoundingClientRect(); if (!r.width) continue;
    const top = r.top + r.height * (844 - 83) / 844;
    const media = ph.querySelector('img, iframe');
    for (const el of document.querySelectorAll('body *')) {
      if (el === media || el.contains(media) || ph.contains(el) && el.matches('.vg-shot') || media && media.contains(el)) continue;
      const cs = getComputedStyle(el); if (cs.visibility === 'hidden' || cs.display === 'none' || parseFloat(cs.opacity) < 0.05) continue;
      if (!ph.contains(el) && cs.position !== 'absolute' && cs.position !== 'fixed') continue;
      const e = el.getBoundingClientRect(); if (e.width < 1 || e.height < 1) continue;
      if (e.left < r.right - 1 && e.right > r.left + 1 && e.top < r.bottom - 1 && e.bottom > top + 1) { out.push(`verdeckt die Tab-Leiste im Handybild: ${el.className || el.tagName}`); break; }
    }
    const img = ph.querySelector('img');
    if (img && !(img.complete && img.naturalWidth > 0)) out.push(`Kachel leer (Bild nicht geladen): ${img.getAttribute('src')}`);
  }
  return [...new Set(out)];
}

async function protoReducedMotion(browser, cfg) {
  const ctx = await browser.newContext({ ...(typeof cfg.ctx === 'string' ? pw.devices[cfg.ctx] : cfg.ctx), reducedMotion: 'reduce' });
  const page = await ctx.newPage();
  await page.goto(`${BASE}b/index.html#finance/list`); await wait(page, 400);
  await page.click('.cs-page.is-top .cs-results a.cs-row'); await wait(page, 60);
  const d = await page.evaluate(() => { const t = document.querySelector('.cs-page.is-top'); return { left: Math.round(t.getBoundingClientRect().left), tr: getComputedStyle(t).transform }; });
  if (Math.abs(d.left) > 1 || (d.tr !== 'none' && !/matrix\(1, 0, 0, 1, 0, 0\)/.test(d.tr))) add(cfg.name, 'Proto Reduced Motion', `Push verschiebt (${JSON.stringify(d)})`);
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

/* ---------- Farbstufen: Kontrast und Owner-Regeln je Stufe × Richtung × App ----------
   Text über axe color-contrast (≥4.5), Grafik (≥3): eigene Icon-Chips, aktives Tab-Icon, Fortschritt, Fokusring.
   In keiner Stufe: Verläufe, Glas (backdrop-filter), farbige Kartenränder. Getönter Seiten-, Kopf- und Tab-Grund nur und
   immer in kräftig, Karten bleiben dort weiss. */
function colorChecks() {
  const out = [];
  const parse = (c) => {
    let m = c.match(/rgba?\(([\d.]+),\s*([\d.]+),\s*([\d.]+)(?:,\s*([\d.]+))?\)/);
    if (m) return [+m[1], +m[2], +m[3], m[4] == null ? 1 : +m[4]];
    m = c.match(/color\(srgb ([\d.e-]+) ([\d.e-]+) ([\d.e-]+)(?: \/ ([\d.]+))?\)/);
    if (m) return [m[1] * 255, m[2] * 255, m[3] * 255, m[4] == null ? 1 : +m[4]];
    return null;
  };
  const over = (top, bot) => [0, 1, 2].map((i) => top[i] * top[3] + bot[i] * (1 - top[3])).concat(1);
  const bgOf = (el) => {
    const layers = [];
    for (let n = el; n && n.nodeType === 1; n = n.parentElement) { const c = parse(getComputedStyle(n).backgroundColor); if (c && c[3] > 0) { layers.push(c); if (c[3] >= 1) break; } }
    return layers.reverse().reduce((acc, c) => over(c, acc), [255, 255, 255, 1]);
  };
  const lum = (c) => { const f = (v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2]); };
  const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
  const vis = (el) => { const r = el.getBoundingClientRect(); return r.width > 1 && r.height > 1 && r.bottom > 0 && r.top < innerHeight && !el.closest('[hidden], [inert]'); };
  const graphic = (el, label, colorOf = (e) => getComputedStyle(e).color, bgEl = el) => {
    const c = parse(colorOf(el)); if (!c) return;
    const r = ratio(over(c, bgOf(bgEl)), bgOf(bgEl));
    if (r < 3) out.push(`Grafik-Kontrast ${r.toFixed(2)} < 3: ${label}`);
  };
  document.querySelectorAll('.cs-page.is-top .cs-ichip--own').forEach((e) => vis(e) && graphic(e, 'eigenes Icon'));
  document.querySelectorAll('.cs-tab[aria-current="page"] .cs-tab__icon').forEach((e) => vis(e) && graphic(e, 'aktives Tab-Icon'));
  document.querySelectorAll('.cs-page.is-top .cs-progressbar > span').forEach((e) => vis(e) && graphic(e, 'Fortschritt', (x) => getComputedStyle(x).backgroundColor, e.parentElement.parentElement));
  /* Owner-Regeln */
  const app = document.querySelector('.cs-app');
  const neutral = (prop) => getComputedStyle(app).getPropertyValue(prop).trim();
  /* Richtung: A bis C ohne Glas; D Glas nur auf Tab-Leiste, Glas-Suche, Kopfleiste und Sheet (≤3 sichtbar) */
  const chrome = getComputedStyle(app).getPropertyValue('--cs-v-chrome').trim() || 'solid';
  const GLASS_OK = '.cs-main > .cs-tabbar, .cs-tabbar__acc, .cs-page > .cs-topbar, .cs-sheet';
  /* Verläufe (Phase C, Owner-Entscheid Energy): App-Logo in allen Richtungen (Kernfarbe bis 55 %, dann Partner);
     Seitengrund nur in D, E und F ausser zurückhaltend (Schein hinter dem Glas, kräftig getönt);
     in E dazu FAB, Kennzahl-Fläche und die KI-Lichtkante (nur während .is-thinking). Sonst nirgends. */
  const farbe = document.documentElement.dataset.csFarbe || 'ausgewogen';
  const gradOk = (el) => el.matches('.cs-logo')
    || (el.matches('.cs-page > .cs-scroll') && (chrome === 'glass' || chrome === 'float') && farbe !== 'zurueckhaltend')
    || (chrome === 'float' && el.matches('.cs-tabbar__acc, .cs-fin-kpi, .cs-pp-figure, .cs-suggest-entry.is-thinking .cs-ki-edge'))
    || (chrome === 'float' && el.matches('.cs-ki-edge') && getComputedStyle(el).visibility === 'hidden'); /* E: Paper-Kennzahl wie Finance; Lichtkante in Ruhe ungemalt */
  let glassN = 0;
  for (const el of document.querySelectorAll('#app *')) {
    const cs = getComputedStyle(el);
    if (cs.backgroundImage.includes('gradient') && !gradOk(el)) { out.push(`Verlauf: ${el.className}`); break; }
    const bf = cs.backdropFilter || cs.webkitBackdropFilter;
    if (bf && bf !== 'none') {
      if (chrome !== 'glass' || !el.matches(GLASS_OK)) { out.push(`Glas (backdrop-filter): ${el.className}`); break; }
      if (/url\(/.test(bf)) out.push(`Glas mit url(): ${el.className}`);
      if (vis(el) && !el.closest('.cs-page:not(.is-top)')) glassN++;
    }
  }
  if (glassN > 3) out.push(`${glassN} Glasflächen gleichzeitig (höchstens 3)`);
  const same = (a, b) => { const x = parse(a), y = parse(b); return x && y && x.slice(0, 3).every((v, i) => Math.abs(v - y[i]) < 2); };
  const hex2rgb = (h) => `rgb(${parseInt(h.slice(1, 3), 16)}, ${parseInt(h.slice(3, 5), 16)}, ${parseInt(h.slice(5, 7), 16)})`;
  const page = document.querySelector('.cs-page.is-top .cs-scroll') || document.querySelector('.cs-page.is-top');
  const grounds = ['--cs-neutral-page', '--cs-neutral-surface', '--cs-neutral-chrome'].map((v) => hex2rgb(neutral(v)));
  /* zurückhaltend und ausgewogen: Seiten- und Kopfgrund neutral. kräftig: beide im getönten App-Grund, Karten weiss */
  const strong = document.documentElement.dataset.csFarbe === 'kraeftig';
  const tinted = hex2rgb(neutral('--cs-color-bg-accent-page') || '#000000');
  const rgbOf = (b) => `rgb(${b.slice(0, 3).map(Math.round).join(', ')})`;
  /* E: tonale Seite (#f1f3f7 mit einem Hauch Partnerfarbe), in jeder Stufe erlaubt, aber hell (jeder Kanal ≥ 236)
     und nur leicht getönt (Kanäle höchstens 12 auseinander) */
  const tonal = chrome === 'float';
  const light = (c) => { const x = parse(c); return x && x.slice(0, 3).every((v) => v >= 236) && Math.max(...x.slice(0, 3)) - Math.min(...x.slice(0, 3)) <= 12; };
  if (page) {
    const b = rgbOf(bgOf(page));
    if (!strong && !grounds.some((g) => same(b, g)) && !(tonal && light(b))) out.push(`Seitengrund getönt: ${b}`);
    if (strong && !same(b, tinted)) out.push(`Seitengrund in kräftig nicht getönt: ${b}`);
  }
  const bar = document.querySelector('.cs-page.is-top > .cs-topbar');
  if (bar && vis(bar)) {
    const bc = getComputedStyle(bar).backgroundColor, c = parse(bc);
    if (!strong && c && c[3] > 0.5 && !grounds.some((g) => same(bc, g)) && !(tonal && light(rgbOf(bgOf(bar))))) out.push(`Kopfleiste farbig: ${bc}`);
    if (strong && !same(rgbOf(bgOf(bar)), tinted)) out.push(`Kopfleiste in kräftig nicht getönt: ${bc}`);
  }
  const tabbar = document.querySelector('.cs-tabbar');
  /* E: die schwebende Werkzeugleiste ist surface-container (eigener Ton), nicht der Seitengrund */
  if (strong && !tonal && tabbar && vis(tabbar) && !same(rgbOf(bgOf(tabbar)), tinted)) out.push(`Tab-Leiste in kräftig nicht getönt: ${getComputedStyle(tabbar).backgroundColor}`);
  if (strong) document.querySelectorAll('.cs-page.is-top .cs-group').forEach((g) => {
    if (g.closest('.cs-suggest-entry, .cs-sheet') || !vis(g)) return;
    const b = parse(getComputedStyle(g).backgroundColor);
    if (b && b[3] > 0.5 && same(getComputedStyle(g).backgroundColor, tinted)) out.push('Karte in kräftig nicht weiss');
  });
  const acc = neutral('--cs-color-bg-accent') ? parse(hex2rgb(neutral('--cs-color-bg-accent'))) : null;
  document.querySelectorAll('.cs-page.is-top .cs-group, .cs-page.is-top .cs-card').forEach((g) => {
    const cs = getComputedStyle(g);
    for (const side of ['Top', 'Left']) { const w = parseFloat(cs[`border${side}Width`]); const c = parse(cs[`border${side}Color`]); if (w > 0 && c && acc && c[3] > 0 && Math.abs(c[0] - acc[0]) + Math.abs(c[1] - acc[1]) + Math.abs(c[2] - acc[2]) < 40) out.push('Kartenrand in App-Farbe'); }
  });
  return [...new Set(out)];
}
/* D Glas: Text und Symbole auf Glas gegen den schlimmsten Hintergrund. Glas = Basis mit Alpha a; dahinter jede
   App-Farbe, Datenfarbe, Tinte und Schwarz (dunkler Inhalt bzw. Scrim). Blur glättet nur, deshalb ohne Blur gerechnet. */
function glassChecks() {
  const out = [];
  const parse = (c) => { let m = c.match(/rgba?\(([\d.]+),\s*([\d.]+),\s*([\d.]+)(?:,\s*([\d.]+))?\)/); if (m) return [+m[1], +m[2], +m[3], m[4] == null ? 1 : +m[4]];
    m = c.match(/color\(srgb ([\d.e-]+) ([\d.e-]+) ([\d.e-]+)(?: \/ ([\d.]+))?\)/); if (m) return [m[1] * 255, m[2] * 255, m[3] * 255, m[4] == null ? 1 : +m[4]]; return null; };
  const probe = document.createElement('i'); document.body.append(probe);
  const rgb = (v) => { probe.style.color = ''; probe.style.color = v; return parse(getComputedStyle(probe).color); };
  const lum = (c) => { const f = (v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2]); };
  const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
  const over = (top, bot) => [0, 1, 2].map((i) => top[i] * top[3] + bot[i] * (1 - top[3]));
  const app = document.querySelector('.cs-app'), cs0 = getComputedStyle(app);
  const worst = ['--cs-color-bg-accent', '--cs-color-text-accent', '--cs-color-indicator-accent', '--cs-color-text-default', ...Array.from({ length: 10 }, (_, i) => `--cs-color-data-${i}`)]
    .map((v) => cs0.getPropertyValue(v).trim()).filter(Boolean).map(rgb).filter(Boolean).concat([[0, 0, 0, 1]]);
  for (const g of document.querySelectorAll('#app *')) {
    const gs = getComputedStyle(g), bf = gs.backdropFilter || gs.webkitBackdropFilter;
    if (!bf || bf === 'none') continue;
    const r = g.getBoundingClientRect(); if (r.width < 2 || r.height < 2 || g.closest('[hidden]')) continue;
    const base = parse(gs.backgroundColor); if (!base) continue;
    for (const el of g.querySelectorAll('*')) {
      const own = [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
      const icon = el.matches('svg.cs-i');
      if (!own && !icon) continue;
      const er = el.getBoundingClientRect(); if (er.width < 1 || er.height < 1 || el.closest('.cs-sr, [aria-hidden="true"]:not(svg)')) continue;
      const es = getComputedStyle(el); if (es.visibility === 'hidden' || parseFloat(es.opacity) === 0) continue;
      /* Text auf einer deckenden Fläche innerhalb des Glases (Gruppe, Kapsel, Knopf) zählt nicht als Text auf Glas */
      let opaque = false, tint = null;
      for (let n = el; n && n !== g; n = n.parentElement) { const b = parse(getComputedStyle(n).backgroundColor); if (b && b[3] >= 0.9) { opaque = true; break; } if (b && b[3] > 0 && !tint) tint = b; }
      if (opaque) continue;
      const col = parse(icon ? es.color : es.color); if (!col) continue;
      const big = parseFloat(es.fontSize) >= 24 || (parseFloat(es.fontSize) >= 18.66 && +es.fontWeight >= 700);
      const need = icon ? 3 : big ? 3 : 4.5;
      let min = 99;
      for (const w of worst) { let comp = over(base, w); if (tint) comp = over(tint, comp); min = Math.min(min, ratio(over(col, comp), comp)); }
      if (min < need) { out.push(`Glas-Kontrast ${min.toFixed(2)} < ${need}: „${(el.textContent || el.getAttribute('aria-label') || 'Symbol').trim().slice(0, 24)}“ in ${g.className.split(' ')[0]}`); }
    }
  }
  probe.remove();
  return [...new Set(out)];
}
async function focusContrast(page) {
  /* erstes fokussierbares Element in der Seite: Fokusring ≥3:1 gegen den Grund */
  return page.evaluate(() => {
    const el = document.querySelector('.cs-page.is-top a[href], .cs-page.is-top button'); if (!el) return null;
    el.focus({ focusVisible: true });
    const cs = getComputedStyle(el); if (cs.outlineStyle === 'none') return null;
    const m = cs.outlineColor.match(/rgba?\(([\d.]+),\s*([\d.]+),\s*([\d.]+)/); if (!m) return null;
    let n = el.parentElement, bg = null;
    for (; n; n = n.parentElement) { const b = getComputedStyle(n).backgroundColor.match(/rgba?\(([\d.]+),\s*([\d.]+),\s*([\d.]+)(?:,\s*([\d.]+))?/); if (b && (b[4] == null || +b[4] > 0.9)) { bg = b; break; } }
    bg = bg || [0, 255, 255, 255];
    const f = (v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
    const L = (r, g, b) => 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
    const a = L(+m[1], +m[2], +m[3]), b2 = L(+bg[1], +bg[2], +bg[3]);
    return (Math.max(a, b2) + 0.05) / (Math.min(a, b2) + 0.05);
  });
}
const FARB_CTX = { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true };
async function farbViews(f, theme, app) {
  const { ctx, page, errs } = await openPage('chromium', FARB_CTX, [(c) => farbeInit(c, f)]);
  const name = `Farbe ${f}`;
  let n = 0;
  for (const v of VIEWS[app]) {
    const hash = `${theme}/${app}/${v.replace('{d}', 'phone')}`;
    await page.goto('about:blank'); await page.goto(`${URL}#${hash}`); await settle(page);
    if ((await page.evaluate(() => document.documentElement.dataset.csFarbe)) !== f) add(name, hash, 'Stufe nicht gesetzt');
    (await page.evaluate(colorChecks)).forEach((i) => add(name, hash, i));
    if (theme === 'd') (await page.evaluate(glassChecks)).forEach((i) => add(name, hash, i));
    (await axe(page)).filter((x) => /color-contrast|non-text/.test(x)).forEach((x) => add(name, hash, 'axe ' + x));
    const fc = await focusContrast(page); if (fc !== null && fc < 3) add(name, hash, `Fokusring-Kontrast ${fc.toFixed(2)} < 3`);
    errs.splice(0).forEach((e) => add(name, hash, 'Console: ' + e));
    n++;
  }
  await ctx.close();
  return n;
}
async function farbProto(f, theme) {
  const { ctx, page, errs } = await openPage('chromium', FARB_CTX, [(c) => farbeInit(c, f)]);
  const name = `Farbe ${f}`;
  let n = 0;
  for (const app of ['paper', 'finance', 'omni']) for (const r of ['home', '?more']) {
    const url = r === '?more' ? `${BASE}${theme}/index.html?farbe=${f}&open=more#${app}/home` : `${BASE}${theme}/index.html?farbe=${f}#${app}/${r}`;
    await page.goto('about:blank'); await page.goto(url); await settle(page, r === '?more' ? 250 : 0);
    (await page.evaluate(colorChecks)).forEach((i) => add(name, `${theme}/ ${app}/${r}`, i));
    if (theme === 'd') {
      /* Glas: Ruhe, gescrollt (Kopfband über Inhalt) und mit Sheet */
      (await page.evaluate(glassChecks)).forEach((i) => add(name, `${theme}/ ${app}/${r}`, i));
      if (r === 'home') { await page.evaluate(() => window.scrollTo(0, 420)); await settle(page, 200); (await page.evaluate(glassChecks)).concat(await page.evaluate(colorChecks)).forEach((i) => add(name, `${theme}/ ${app}/${r} gescrollt`, i)); }
    }
    (await axe(page)).filter((x) => /color-contrast/.test(x)).forEach((x) => add(name, `${theme}/ ${app}/${r}`, 'axe ' + x));
    if (r === '?more' && !(await page.evaluate((x) => { const p = [...document.querySelectorAll('.cs-sheet [data-action="proto-farbe"][aria-pressed="true"]')]; return p.length === 1 && p[0].dataset.id === x; }, f))) add(name, `${theme}/ ${app}/${r}`, 'Farbe-Schalter zeigt die Stufe nicht');
    errs.splice(0).forEach((e) => add(name, `${theme}/ ${app}/${r}`, 'Console: ' + e));
    n++;
  }
  await ctx.close();
  return n;
}
async function farbGegen() {
  /* Gegenprobe: Verlauf, getönter Grund, blasses Tab-Icon und farbige Kopfleiste müssen anschlagen */
  for (const f of ['ausgewogen', 'kraeftig']) {
    const { ctx, page } = await openPage('chromium', FARB_CTX, [(c) => farbeInit(c, f)]);
    await page.goto('about:blank'); await page.goto(`${URL}#a/paper/app/phone/home/doc:p1`); await settle(page);
    /* ausgewogen: getönter Grund und farbige Kopfleiste verboten; kräftig: neutraler Grund und weisse Kopf-/Tab-Leiste verboten */
    const ground = f === 'kraeftig' ? '#ffffff' : '#ffe7e1', bar = f === 'kraeftig' ? '#ffffff' : '#d54220';
    await page.addStyleTag({ content: `.cs-page.is-top .cs-group{background-image:linear-gradient(#fff,#eee)!important}.cs-page.is-top .cs-scroll,.cs-page.is-top{background:${ground}!important}.cs-tab[aria-current="page"] .cs-tab__icon{color:#f4f4f4!important}.cs-page.is-top>.cs-topbar{background:${bar}!important}.cs-tabbar{background:#fff!important}` }); await settle(page);
    const hits = await page.evaluate(colorChecks);
    const keys = f === 'kraeftig' ? ['Verlauf', 'Seitengrund', 'Tab-Icon', 'Kopfleiste', 'Tab-Leiste'] : ['Verlauf', 'Seitengrund', 'Tab-Icon', 'Kopfleiste'];
    for (const k of keys) if (!hits.some((h) => h.includes(k))) add(`Farbe ${f}`, 'Gegenprobe', `${k} schlägt nicht an`);
    /* D: Glas auf einer Karte und grauer Text auf klarem Glas müssen anschlagen */
    await page.goto('about:blank'); await page.goto(`${BASE}d/index.html?farbe=${f}#paper/home`); await settle(page);
    await page.addStyleTag({ content: '.cs-page.is-top .cs-group{backdrop-filter:blur(8px)!important;-webkit-backdrop-filter:blur(8px)!important}.cs-main>.cs-tabbar{background:rgb(255 255 255/.5)!important}.cs-main>.cs-tabbar .cs-tab__label{color:#8e8e93!important}' });
    if (!(await page.evaluate(colorChecks)).some((h) => h.includes('Glas'))) add(`Farbe ${f}`, 'Gegenprobe', 'Glas auf Karte schlägt nicht an');
    if (!(await page.evaluate(glassChecks)).some((h) => h.includes('Glas-Kontrast'))) add(`Farbe ${f}`, 'Gegenprobe', 'Glas-Kontrast schlägt nicht an');
    await ctx.close();
  }
  return 0;
}

/* ---------- Entwurf (kit/): Aufgaben ---------- */
const mockInits = (cfg) => [
  (ctx) => farbeInit(ctx, FARBE),
  async (ctx) => { if (cfg.text19) await ctx.addInitScript(() => document.addEventListener('DOMContentLoaded', () => { const st = document.createElement('style'); st.textContent = 'html{font-size:19px!important}'; document.head.append(st); })); },
];
async function mockViews(cfg, theme, app) {
  const { ctx, page, errs } = await openPage(cfg.browser, cfg.ctx, mockInits(cfg));
  let n = 0;
  for (const v of VIEWS[app]) {
    const hash = `${theme}/${app}/${v.replace('{d}', cfg.device)}`;
    await page.goto('about:blank');
    await page.goto(`${URL}#${hash}`);
    await settle(page);
    const issues = await page.evaluate(pageChecks, cfg.min);
    issues.forEach((i) => add(cfg.name, hash, i));
    (await page.evaluate(layoutChecks)).forEach((i) => add(cfg.name, hash, 'Layout: ' + i));
    (await axe(page)).forEach((v2) => add(cfg.name, hash, 'axe ' + v2));
    errs.splice(0).forEach((e) => add(cfg.name, hash, 'Console: ' + e));
    n++;
  }
  await ctx.close();
  return n;
}
async function mockInteract(cfg, theme) {
  const { ctx, page, errs } = await openPage(cfg.browser, cfg.ctx, mockInits(cfg));
  if (cfg.interact) { await interactions(page, cfg, theme); errs.splice(0).forEach((e) => add(cfg.name, 'Interaktion', 'Console: ' + e)); }
  await keyboardRun(page, cfg, theme);
  await ctx.close();
  return 0;
}
async function mockExtra(cfg) {
  const browser = await browserFor(cfg.browser);
  await reducedMotion(browser, cfg); await systemBack(browser, cfg);
  return 0;
}

/* ---------- Runde 7: Layout-Matrix und öffentliche Links ----------
   Layout: Einstiegsseiten (Vergleich, Kit, Prototypen je App, Mehr-Sheet) bei 8 Breiten × 3 Farbstufen × 2 Marken
   auf Überschneidungen, Überlauf, abgeschnittenen Text und Notumbrüche (tests/layout-checks.js). */
const LAYOUT_W = { 320: 568, 375: 812, 402: 874, 440: 956, 768: 1024, 1024: 768, 1280: 800, 1440: 900, 1920: 1080 };
const LAYOUT_PAGES = ['index.html', 'kit/index.html', ...THEMES.flatMap((d) => ['paper', 'finance', 'omni'].flatMap((a) => [`${d}/index.html#${a}/home`, `${d}/index.html?open=more#${a}/home`]))];
async function layoutTask(pg, w) {
  const mobile = w < 768;
  const { ctx, page, errs } = await openPage('chromium', { viewport: { width: w, height: LAYOUT_W[w] }, deviceScaleFactor: 1, isMobile: mobile, hasTouch: mobile });
  let n = 0;
  for (const f of FARBEN) for (const brand of ['', 'niiku']) {
    const [file0, hash] = pg.split('#'); const [file, qs] = file0.split('?'); const q = new URLSearchParams(qs || '');
    if (f !== 'ausgewogen') q.set('farbe', f); if (brand) q.set('brand', brand);
    const u = `${file}${q.toString() ? `?${q}` : ''}${hash ? `#${hash}` : ''}`;
    const where = `${w} ${u}`;
    await page.goto('about:blank'); await page.goto(BASE + u); await settle(page, q.has('open') ? 250 : 0);
    (await page.evaluate(layoutChecks)).forEach((i) => add('Layout', where, i));
    if (file === 'index.html') {
      await page.waitForFunction(() => [...document.querySelectorAll('#vgMatrix img')].every((i) => i.complete), null, { timeout: 5000 }).catch(() => {});
      (await page.evaluate(pageChecksCompare)).forEach((i) => add('Layout', where, i));
    }
    errs.splice(0).forEach((e) => add('Layout', where, 'Console: ' + e));
    n++;
  }
  await ctx.close();
  return n;
}
/* Gegenprobe: eine erzwungene Überschneidung, ein Notumbruch und ein Überlauf müssen anschlagen */
async function layoutGegen() {
  const { ctx, page } = await openPage('chromium', { viewport: { width: 375, height: 812 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
  await page.goto('about:blank'); await page.goto(`${BASE}a/index.html#paper/home`); await settle(page);
  await page.addStyleTag({ content: '.cs-page.is-top .cs-section__link{transform:translateX(-300px)}.cs-page.is-top :is(.cs-stat__label, .cs-pp-figure dt){width:30px!important;overflow-wrap:anywhere}.cs-page.is-top .cs-section h2{width:20px!important;white-space:nowrap!important}' }); await settle(page);
  const hits = await page.evaluate(layoutChecks);
  for (const k of ['Überschneidung', 'Notumbruch', 'läuft über']) if (!hits.some((h) => h.includes(k))) add('Layout', 'Gegenprobe', `${k} schlägt nicht an`);
  /* Anti-KI-Regeln (Runde 9): Pillen-Knopf, zu viele Schriftgrössen, linker Farbbalken, Funkel-Symbol */
  await page.goto('about:blank'); await page.goto(`${BASE}a/index.html#paper/home`); await settle(page);
  await page.evaluate(() => {
    const c = document.querySelector('.cs-page.is-top .cs-content');
    c.insertAdjacentHTML('afterbegin', '<button class="cs-btn cs-btn--primary" type="button" style="border-radius:999px">Pille</button>'
      + '<div style="border-left:4px solid #c8102e;padding:8px 12px;min-height:40px">Hinweis mit Balken</div>'
      + '<span class="cs-i-sparkles" style="display:inline-block;width:20px;height:20px;background:#ddd"></span>'
      + ['11px', '13px', '15px', '19px', '26px'].map((f) => `<p style="font-size:${f}">Grösse ${f}</p>`).join(''));
  });
  const hits2 = await page.evaluate(layoutChecks);
  for (const k of ['Pillen-Knopf', 'Schriftgrössen', 'Farbbalken', 'Funkel']) if (!hits2.some((h) => h.includes(k))) add('Layout', 'Gegenprobe', `${k} schlägt nicht an`);
  await ctx.close();
  return 0;
}
/* Links: jede öffentliche URL lädt (200), rendert und behält ihren Zustand; keine veröffentlichte Datei fehlt */
async function linksTask(list) {
  const { ctx, page, errs } = await openPage('chromium', { viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
  let n = 0;
  for (const p of list) {
    const where = PUBLIC.PUBLISHED + p.url;
    await page.goto('about:blank');
    const res = await page.goto(BASE + p.url);
    if (!res || res.status() !== 200) { add('Links', where, `HTTP ${res ? res.status() : 'keine Antwort'}`); continue; }
    if (p.kind === 'manifest') {
      let m = null; try { m = JSON.parse(await res.text()); } catch { add('Links', where, 'Manifest kein JSON'); }
      if (m) for (const [k, v] of Object.entries(PUBLIC.MANIFEST)) if (m[k] !== v) add('Links', where, `Manifest ${k} ist ${JSON.stringify(m[k])}, erwartet ${JSON.stringify(v)}`);
      n++; continue;
    }
    await settle(page, p.more ? 250 : 0);
    const st = await page.evaluate(() => ({
      hash: location.hash.slice(1), farbe: document.documentElement.dataset.csFarbe || document.querySelector('#vgFarben [aria-pressed="true"]')?.dataset.farbe,
      matrixFarbe: [...document.querySelectorAll('#vgMatrix img')].map((i) => i.getAttribute('src')).join(' '),
      h1: (document.querySelector('.cs-page.is-top h1, .vg h1, main h1, h1')?.textContent || '').trim(),
      proto: !!document.querySelector('.cs-page.is-top .cs-scroll *'),
      kit: !!document.querySelector('#mkStage .cs-app *'),
      vg: !!document.querySelector('#vgMatrix *'),
      brand: (document.querySelector('.cs-platform')?.textContent || '').trim(),
      more: document.querySelector('.cs-sheet-layer[data-kind="more"]') ? !document.querySelector('.cs-sheet-layer[data-kind="more"]').hidden : false,
      anchors: [...document.querySelectorAll('[id]')].map((e) => e.id),
    }));
    if (!st.h1) add('Links', where, 'keine Überschrift gerendert');
    if (p.kind === 'proto' && !st.proto) add('Links', where, 'Prototyp leer');
    if (p.kind === 'kit' && !st.kit) add('Links', where, 'Kit zeigt keine App');
    if (p.kind === 'vergleich' && !st.vg) add('Links', where, 'Matrix leer');
    if (p.hash && st.hash !== p.hash) add('Links', where, `Route springt auf #${st.hash}`);
    if (p.farbe && st.farbe !== p.farbe) add('Links', where, `Farbstufe ${st.farbe} statt ${p.farbe}`);
    if (p.kind === 'vergleich' && p.farbe && p.farbe !== 'ausgewogen' && !st.matrixFarbe.includes(`-${p.farbe}.jpg`)) add('Links', where, 'Matrix zeigt nicht die Bilder der Stufe');
    if (p.brand && st.brand !== p.brand) add('Links', where, `Marke „${st.brand}“ statt ${p.brand}`);
    if (p.more && !st.more) add('Links', where, 'Mehr-Sheet nicht offen');
    if (p.anchor && !st.anchors.includes(p.anchor)) add('Links', where, `Anker #${p.anchor} fehlt`);
    errs.splice(0).forEach((e) => add('Links', where, 'Console: ' + e));
    n++;
  }
  await ctx.close();
  return n;
}
/* D Glas: Scroll-Ruckeln in WebKit (iPhone 15). Scrollt die Paper- und Finance-Startseite in 60 Schritten unter Kopfband
   und Tab-Kapsel und misst die Frame-Abstände per requestAnimationFrame. Vergleich mit A. Bericht, kein Grenzwert:
   Headless-WebKit unter Linux rendert ohne GPU-Compositor, die Zahlen zeigen nur das Verhältnis. */
const JANK = [];
async function jankTask(theme, app) {
  const { ctx, page } = await openPage('webkit', 'iPhone 15');
  await page.goto(`${BASE}${theme}/index.html#${app}/home`); await settle(page);
  const r = await page.evaluate(async () => {
    const H = document.documentElement.scrollHeight - innerHeight; const ts = [];
    let last = performance.now();
    for (let i = 0; i <= 120; i++) { window.scrollTo(0, (i % 60) / 59 * H * (i < 60 ? 1 : 1)); await new Promise((r2) => requestAnimationFrame(r2)); const t = performance.now(); ts.push(t - last); last = t; }
    ts.shift(); ts.sort((a, b) => a - b);
    const q = (p) => ts[Math.min(ts.length - 1, Math.floor(p * ts.length))];
    return { median: q(0.5), p95: q(0.95), max: ts[ts.length - 1], over20: ts.filter((x) => x > 20).length, n: ts.length, glass: [...document.querySelectorAll('#app *')].filter((e) => { const b = getComputedStyle(e).backdropFilter || getComputedStyle(e).webkitBackdropFilter; return b && b !== 'none'; }).length };
  });
  JANK.push({ theme, app, ...r });
  await ctx.close();
  return 1;
}
function filesTask() {
  /* jede veröffentlichte (in HEAD eingecheckte) Datei existiert noch unter demselben Pfad */
  let files = [];
  try { files = require('child_process').execSync('git ls-tree -r --name-only HEAD -- .', { cwd: path.join(__dirname, '..'), encoding: 'utf8' }).split('\n').filter(Boolean); } catch (e) { add('Links', 'Dateien', 'git ls-tree nicht möglich: ' + String(e).split('\n')[0]); return 0; }
  const gone = files.filter((f) => !fs.existsSync(path.join(__dirname, '..', f)));
  gone.forEach((f) => add('Links', 'Dateien', `veröffentlichte Datei fehlt: ${f}`));
  /* Demo-Sauberkeit: keine echten Namen, Banken, Arbeitgeber, Orte oder Gesundheitsthemen in den Textdateien der Seite.
     Die gesperrten Namen stehen nur als Prüfsumme hier (sha256, erste 16 Zeichen), damit diese öffentliche Datei sie nicht selbst nennt.
     Verglichen werden einzelne Wörter und Wortpaare; Namen klein, Abkürzungen in Grossschrift. */
  const crypto = require('crypto');
  const H = (x) => crypto.createHash('sha256').update(x).digest('hex').slice(0, 16);
  const BAD_LOWER = new Set(["95f728c0baa814dd","d0a52f0b966c5d11","4d91e77b568c21ec","32a0668ee4e8f835","541ae82a911b41c3","cc967443070ab409","0bdd5f970575805c","30cfe223e44c2e89","1031efe5afad57bb","bd0904b043e70ff8","9aa26756cc9def1c","4e4d793d5959812b","9d8d7dcb8f6d4d71","e4f9c522e1c89280","13b0a63aa355f8c3","201f10d5d64518d8","5e789e62e927d889","323ffa49fe236837","0548b6ee63f650d9","b597febc1a62161c","b65cbdbbbf43d307"]);
  const BAD_EXACT = new Set(["bf7c3cd8149e84c6","a1dd6dfa5e504345"]);
  const BAD_TOPIC = /arzt|ärzt|Spital|Praxis|Krankenkasse|\bEKG\b/i; /* Gesundheitsthemen, keine Namen */
  const badIn = (l) => {
    const t = l.match(/[\p{L}\d]+/gu) || [];
    for (let i = 0; i < t.length; i++) {
      const one = t[i], two = i + 1 < t.length ? `${t[i]} ${t[i + 1]}` : null;
      for (const w of [one, two]) { if (!w) continue; if (BAD_LOWER.has(H(w.toLowerCase())) || BAD_EXACT.has(H(w))) return w; }
    }
    const m = l.match(BAD_TOPIC); return m ? m[0] : null;
  };
  const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? (e.name === 'node_modules' ? [] : walk(path.join(d, e.name))) : [path.join(d, e.name)]));
  for (const f of walk(path.join(__dirname, '..')).filter((x) => /\.(html|js|css|json|webmanifest|svg|md|txt)$/.test(x) && !x.endsWith(path.join('tests', 'accept.js')) && !/OFL-/.test(x))) {
    const lines = fs.readFileSync(f, 'utf8').split('\n');
    lines.forEach((l, i) => { const m = badIn(l); if (m) add('Links', 'Demo-Daten', `${path.relative(path.join(__dirname, '..'), f)}:${i + 1} enthält „${m}“`); });
  }
  return 0;
}

(async () => {
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  BASE = `http://127.0.0.1:${server.address().port}/entwuerfe/designsprache/`;
  URL = `${BASE}kit/index.html`;
  const t0 = Date.now();
  /* Aufgabenliste in fester Reihenfolge; lange Aufgaben (Interaktionen) starten zuerst */
  const tasks = [];
  const T = (label, run, long = false) => tasks.push({ label, run, long });
  const themesOf = (cfg) => (QUICK ? ['a'] : cfg.themes || THEMES);
  if (!ONLY || ONLY === 'mock') for (const cfg of CONFIGS) {
    for (const theme of themesOf(cfg)) for (const app of APPS) T(cfg.name, () => mockViews(cfg, theme, app));
    if (cfg.interact || cfg.keyboard) for (const theme of themesOf(cfg)) T(cfg.name, () => mockInteract(cfg, theme), true);
    if (cfg.interact) T(cfg.name, () => mockExtra(cfg), true);
  }
  if (!ONLY || ONLY === 'proto') for (const cfg of PROTO_CONFIGS) {
    for (const theme of QUICK ? ['a'] : THEMES) for (const app of Object.keys(PROTO_VIEWS)) T(cfg.name, () => protoViews(cfg, theme, app));
    if (cfg.side || cfg.corner) T(cfg.name, () => protoGegen(cfg));
    if (cfg.interact) { for (const theme of QUICK ? ['a'] : THEMES) T(cfg.name, () => protoInteract(cfg, theme), true); T(cfg.name, () => protoExtra(cfg), true); }
  }
  if (!ONLY || ONLY === 'farbe') for (const f of FARBEN) {
    for (const theme of QUICK ? ['a'] : THEMES) { for (const app of APPS) T(`Farbe ${f}`, () => farbViews(f, theme, app)); T(`Farbe ${f}`, () => farbProto(f, theme)); }
    if (f === 'kraeftig') T('Farbe Gegenprobe', () => farbGegen());
  }
  if (!ONLY || ONLY === 'layout') {
    for (const pg of LAYOUT_PAGES) for (const w of Object.keys(LAYOUT_W).map(Number)) T('Layout', () => layoutTask(pg, w));
    T('Layout', () => layoutGegen());
  }
  if (ONLY === 'jank' || (!ONLY && !QUICK)) for (const t of ['a', 'd', 'f']) for (const app of ['paper', 'finance']) for (let k = 0; k < 3; k++) T('Jank', () => jankTask(t, app));
  if (!ONLY || ONLY === 'links') {
    const all = PUBLIC.pages();
    for (let i = 0; i < all.length; i += 16) { const chunk = all.slice(i, i + 16); T('Links', () => linksTask(chunk)); }
    T('Links', async () => filesTask());
  }
  const mine = tasks.map((t, i) => i).filter((i) => !SHARD || i % SHARD[1] === SHARD[0]);
  const order = [...mine.filter((i) => tasks[i].long), ...mine.filter((i) => !tasks[i].long)];
  const left = {}; mine.forEach((i) => { left[tasks[i].label] = (left[tasks[i].label] || 0) + 1; });
  const results = []; let checked = 0, next = 0;
  const worker = async () => {
    while (next < order.length) {
      const i = order[next++];
      const out = [];
      try { const c = await ALS.run(out, () => tasks[i].run()); checked += c || 0; /* erst nach dem await addieren, sonst gehen parallele Zählungen verloren */ } catch (e) { out.push(`[${tasks[i].label}] Aufgabe ${i}: Fehler ${String(e).split('\n')[0]}`); }
      results[i] = out;
      if (--left[tasks[i].label] === 0) console.log(`${tasks[i].label}: fertig`);
    }
  };
  await Promise.all(Array.from({ length: Math.min(JOBS, order.length) }, worker));
  for (const b of Object.values(browsers)) await (await b).close();
  server.close();
  if (JANK.length) {
    console.log('\nScroll-Ruckeln WebKit iPhone 15 (ms je Frame, 120 Schritte, 3 Läufe):');
    const key = (j) => `${j.theme}/${j.app}`;
    for (const k of [...new Set(JANK.map(key))]) { const js = JANK.filter((j) => key(j) === k); const avg = (f) => (js.reduce((a, j) => a + j[f], 0) / js.length).toFixed(1); console.log(`  ${k}: Median ${avg('median')}, p95 ${avg('p95')}, max ${avg('max')}, Frames > 20 ms ${avg('over20')} von ${js[0].n}, Glasflächen ${js[0].glass}`); }
  }
  const uniq = [...new Set([...findings, ...mine.flatMap((i) => results[i] || [])])];
  console.log(`\nAbnahme: ${checked} Ansichten in ${CONFIGS.length} Konfigurationen, ${((Date.now() - t0) / 1000).toFixed(0)} s (${Math.min(JOBS, order.length)} parallel${SHARD ? `, Shard ${SHARD.join('/')}` : ''})`);
  if (uniq.length) { console.log(`${uniq.length} Fund(e):`); uniq.forEach((f) => console.log('- ' + f)); process.exit(1); }
  console.log('keine Funde');
})().catch((e) => { console.error(e); process.exit(2); });
