#!/usr/bin/env node
/* Erzeugt alle Bilder der Vergleichsseite und der Prototypen (kein Test): node tools/assets.js [teil] [--jobs=N]
   - <richtung>/icon-180.png, icon-192.png, icon-512.png (Home-Bildschirm)
   - <richtung>/startup-1206x2622.png, startup-1320x2868.png (Startbild iPhone 17/18 Pro und Pro Max)
   - img/hero-<richtung>.jpg und img/hero-niiku.jpg (Paper-Eingang, iPhone-Breite)
   - img/detail-<richtung>.png (Titel, Zeile, Knopf bei 2×)
   - img/m/<sicht>-<richtung>-<app>[-zurueckhaltend|-kraeftig].jpg (statische Matrix je Farbstufe, Live-iframe erst auf Tippen)
   - img/eigen-<app>-<baustein>.jpg (app-eigene Bausteine, A und E nebeneinander; Teil „bausteine“) */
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
/* Schrift im Icon: Systemschrift-Richtungen (A, C, D) zeigen auf dem iPhone SF Pro; beim Erzeugen steht SF nicht zur
   Verfügung, darum Inter als nächstliegender Ersatz (wie die Ersatzkette in --cs-font-family-system). B: Titelschrift
   Bricolage, E: Google Sans Flex, F Kombi: Systemschrift wie A (Inter als Ersatz). Seitenfarbe = --cs-neutral-page der Richtung. */
const DIRS = [{ k: 'a', page: '#f4f5f7', font: 'Inter' }, { k: 'b', page: '#f4f3f0', font: 'Bricolage Grotesque' }, { k: 'c', page: '#ffffff', font: 'Inter' },
  /* Runde 9 */ { k: 'd', page: '#f2f2f7', font: 'Inter' }, { k: 'e', page: '#fbfbfd', font: 'Google Sans Flex' }, { k: 'f', page: '#f4f5f7', font: 'Inter' }];
/* Energy-Prinzip (Phase C): Icon mit einer dominanten Farbe. Die Prototypen starten in Paper, darum Paper-Rot: Kernfarbe
   bis 55 %, dann Partner (oklch), dazu eine durchscheinende Scheibe in der dritten Farbe hinter dem Buchstaben (1 + 1 = 3).
   Die Silhouette (Buchstabe der Richtung in ihrer Schrift) trägt auch ohne Farbe (iOS-Monochrom-Icons). */
const ENERGY = { core: '#d9381e', stops: '#d9381e 55%, #ff8a7a 82%, #ffb3c7', third: '#ff6f9a' };
const VIEWS = {
  start: { paper: 'paper/home', finance: 'finance/home', omni: 'omni/home' },
  list: { paper: 'paper/list', finance: 'finance/list', omni: 'omni/mail' },
  detail: { paper: 'paper/home/doc:p2', finance: 'finance/list/booking:1', omni: 'omni/mail/mail:m2' },
  sheet: { paper: 'paper/home', finance: 'finance/home', omni: 'omni/home' },
  suggest: { paper: 'paper/home/suggest:paper', finance: 'finance/home/suggest:finance', omni: 'omni/home/suggest:omni' },
};
const ONLY = process.argv[2] && !process.argv[2].startsWith('--') ? process.argv[2] : ''; /* optional: icons | heroes | details | matrix | startup | bausteine */
const JOBS = Math.max(1, Number((process.argv.find((a) => a.startsWith('--jobs=')) || '').slice(7)) || Math.min(12, Math.floor(require('os').cpus().length / 2)));
const want = (x) => !ONLY || ONLY === x;
/* --dir=f[,d]: nur diese Richtungen erzeugen (übrige Bilder bleiben unverändert) */
const DIR_ONLY = (process.argv.find((a) => a.startsWith('--dir=')) || '').slice(6).split(',').filter(Boolean);
if (DIR_ONLY.length) DIRS.splice(0, DIRS.length, ...DIRS.filter((d) => DIR_ONLY.includes(d.k)));

(async () => {
  const t0 = Date.now();
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const BASE = `http://127.0.0.1:${server.address().port}/entwuerfe/designsprache/`;
  const b = await pw.chromium.launch();
  const iconHtml = (d, size) => `<!doctype html><html><head><link rel="stylesheet" href="${BASE}fonts.css"><style>
      html,body{margin:0;width:${size}px;height:${size}px;background:${ENERGY.core}}
      .i{position:relative;width:${size}px;height:${size}px;display:grid;place-items:center;overflow:hidden;background:linear-gradient(155deg in oklch, ${ENERGY.stops})}
      .o{position:absolute;width:${size * 0.62}px;height:${size * 0.62}px;right:${size * -0.06}px;bottom:${size * -0.08}px;border-radius:50%;background:${ENERGY.third};opacity:.55;mix-blend-mode:screen}
      b{position:relative;font:${d.w || 700} ${size * 0.6}px/1 '${d.font}',Inter,sans-serif;letter-spacing:-0.04em;color:#fff;margin-top:${size * 0.02}px}
    </style></head><body><div class="i"><span class="o"></span><b>${d.k.toUpperCase()}</b></div></body></html>`;
  if (want('icons')) {
    for (const d of DIRS) for (const s of [512, 192, 180]) {
      const p = await b.newPage({ viewport: { width: s, height: s } });
      await p.goto(BASE + 'fonts.css'); await p.setContent(iconHtml(d, s)); /* gleiche Herkunft, sonst lädt keine Schrift */ await p.evaluate(([f, w]) => document.fonts.load(`${w} 16px '${f}'`).then(() => document.fonts.ready), [d.font, d.w || 700]); /* Schnitt laden, der gezeichnet wird */ await p.waitForTimeout(100);
      fs.writeFileSync(path.join(DIR, d.k, `icon-${s}.png`), await p.screenshot());
      await p.close();
    }
  }
  if (want('startup')) {
    for (const d of DIRS) for (const [w, h] of [[402, 874], [440, 956]]) {
      const p = await b.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 3 });
      await p.goto(BASE + 'fonts.css');
      await p.setContent(`<!doctype html><html><head><link rel="stylesheet" href="${BASE}fonts.css"><style>html,body{margin:0;height:100%;background:${d.page}}body{display:grid;place-items:center}b{font:${d.w || 700} 96px/1 '${d.font}',Inter,sans-serif;letter-spacing:-0.04em;color:#16181d}</style></head><body><b>${d.k.toUpperCase()}</b></body></html>`);
      await p.evaluate(([f, w]) => document.fonts.load(`${w} 16px '${f}'`).then(() => document.fonts.ready), [d.font, d.w || 700]); /* Schnitt laden, der gezeichnet wird */ await p.waitForTimeout(100);
      fs.writeFileSync(path.join(DIR, d.k, `startup-${w * 3}x${h * 3}.png`), await p.screenshot());
      await p.close();
    }
  }
  /* Statusleiste wie im Kit-Rahmen (9:41, Insel) samt Safe Area oben 62 und Home-Indikator 34: ohne sie klebt der Inhalt
     optisch am oberen Bildrand und die Proportionen wirken falsch (Rückmeldung Nik, Runde 9) */
  const kitHtml = fs.readFileSync(path.join(DIR, 'kit', 'index.html'), 'utf8');
  const STATUS = (kitHtml.match(/<div class="mk-status"[\s\S]*?<\/div>\s*<div class="mk-island"[^>]*><\/div>/) || [''])[0];
  if (!STATUS) throw new Error('Statusleiste im Kit nicht gefunden');
  const withStatus = (ctx) => ctx.addInitScript((html) => {
    document.addEventListener('DOMContentLoaded', () => {
      document.documentElement.style.setProperty('--cs-frame-top', '62px');
      document.documentElement.style.setProperty('--cs-frame-bottom', '34px');
      const st = document.createElement('style');
      st.textContent = `.as-status .mk-status{position:fixed;inset:0 0 auto 0;height:54px;z-index:2147483646;pointer-events:none;display:flex;align-items:center;justify-content:space-between;padding:8px 32px 0 48px;font:600 17px/1 -apple-system,'Inter',system-ui,sans-serif;color:#000;letter-spacing:-.01em}
        .as-status .mk-status svg{height:12px;width:auto;fill:currentColor}.as-status .mk-status__r{display:flex;gap:6px;align-items:center}
        .as-status .mk-island{position:fixed;top:11px;left:50%;width:124px;height:36px;margin-left:-62px;border-radius:20px;background:#000;z-index:2147483647;pointer-events:none}
        .as-status .mk-home{position:fixed;left:50%;bottom:8px;width:140px;height:5px;margin-left:-70px;border-radius:3px;background:#000;z-index:2147483647;pointer-events:none}`;
      const d = document.createElement('div'); d.className = 'as-status'; d.innerHTML = html + '<div class="mk-home"></div>';
      document.head.append(st); document.body.append(d);
    });
  }, STATUS);
  const phone = async (dpr) => { const c = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: dpr, isMobile: true, hasTouch: true }); await withStatus(c); return c; };
  /* Inhalt fertig: Schriften und Bilder geladen, keine endliche Animation läuft mehr (Seiten blenden beim Laden ein;
     ein Screenshot davor zeigt nur den Kopf, Runde 9 AK 3), Scrollstand ruhig */
  const ready = (p) => p.evaluate(async () => {
    await document.fonts.ready;
    await Promise.all([...document.images].filter((i) => !i.complete).map((i) => new Promise((r) => { i.onload = i.onerror = r; })));
    const t0 = performance.now(); let calm = 0;
    while (performance.now() - t0 < 4000 && calm < 6) {
      await new Promise((r) => requestAnimationFrame(r));
      const busy = document.getAnimations().some((a) => a.playState === 'running' && a.effect && a.effect.getTiming().iterations !== Infinity);
      calm = busy ? 0 : calm + 1;
    }
  });
  if (want('heroes')) {
    /* Hero 390×520 (Seitenverhältnis der Karten): an einer sauberen Grenze geschnitten. Zeilen einer Gruppe, die nicht
       ganz ins Bild passen, fallen weg (die Gruppe endet mit ihrer eigenen Rundung); Blöcke, die danach noch über die
       Kante reichen, werden unsichtbar. So ist keine Zeile angeschnitten und das Bild nie leer. */
    const HERO_H = 520;
    const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
    await withStatus(ctx);
    const h = await ctx.newPage();
    for (const [name, url] of [...DIRS.map((d) => [d.k, `${d.k}/index.html#paper/home`]), ...(DIR_ONLY.length ? [] : [['niiku', 'a/index.html?brand=niiku#paper/home']])]) {
      /* D bis F (Runde 9): schwebende Leiste gehört ins Bild, deshalb ein 520 hohes Gerät. D und F zeigen Inhalt unter
         der Glas-Kapsel (das ist das Glas); E endet über der Werkzeugleiste. */
      const floating = ['d', 'e', 'f'].includes(name);
      await h.setViewportSize({ width: 390, height: floating ? HERO_H : 844 });
      await h.goto('about:blank'); await h.goto(BASE + url); await ready(h); await h.waitForTimeout(300);
      const n = await h.evaluate(({ H, glass }) => {
        const pg = document.querySelector('.cs-page.is-top');
        const bars = [...document.querySelectorAll('.cs-main > .cs-tabbar')].map((e) => e.getBoundingClientRect()).filter((r) => r.height > 0 && r.top > innerHeight / 2);
        const limit = glass ? Infinity : Math.min(H, ...bars.map((r) => r.top)) - 8;
        if (glass) return pg.querySelectorAll('.cs-row').length;
        for (const li of pg.querySelectorAll('.cs-group > li')) if (li.getBoundingClientRect().bottom > limit) li.style.display = 'none';
        for (const g of pg.querySelectorAll('.cs-group')) if (![...g.children].some((k) => k.style.display !== 'none')) g.style.display = 'none';
        const blocks = [...pg.querySelectorAll('.cs-stats, .cs-suggest-entry, .cs-section, .cs-group, .cs-start-grid > * > *')];
        for (const e of blocks) if (e.getBoundingClientRect().bottom > limit) e.style.visibility = 'hidden';
        /* Sektionskopf ohne sichtbare Gruppe darunter ebenfalls weg */
        for (const sec of pg.querySelectorAll('.cs-section')) { const nx = sec.nextElementSibling; if (nx && (nx.style.visibility === 'hidden' || nx.style.display === 'none')) sec.style.visibility = 'hidden'; }
        return [...pg.querySelectorAll('.cs-row, .cs-stats > *, .cs-pp-figures > *')].filter((r) => { const b = r.getBoundingClientRect(); return b.height && b.bottom <= limit && getComputedStyle(r).visibility !== 'hidden'; }).length;
      }, { H: HERO_H, glass: name === 'd' || name === 'f' });
      await h.waitForTimeout(100);
      await h.screenshot({ path: path.join(DIR, 'img', `hero-${name}.jpg`), type: 'jpeg', quality: 80, clip: { x: 0, y: 0, width: 390, height: HERO_H } });
      if (n < 1) throw new Error(`hero-${name}: kein Inhalt im Bild`);
      console.log(`hero-${name}: ${n} Zeilen und Kennzahlen`);
    }
    await ctx.close();
  }
  if (want('details')) {
    /* Drei Ausschnitte je Richtung bei 2×: Titel (Paper-Eingang), erste Zeile „Fällig“, Knöpfe eines Vorschlags.
       Zeile und Knöpfe werden als ganze Karte freigestellt (andere Zeilen und Kartenteile ausgeblendet), damit der
       Ausschnitt keine Kante mitten in einer Fläche hat und nichts angeschnitten ist. Breite 375 (iPhone mini). */
    const ctx = await b.newContext({ viewport: { width: 375, height: 812 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true }); const p = await ctx.newPage();
    const clip = async (url, sel, card) => {
      await p.goto('about:blank'); await p.goto(BASE + url); await ready(p); await p.waitForTimeout(200);
      const r = await p.evaluate(({ x, card: c }) => {
        let el = document.querySelector(x);
        if (c) {
          const li = el.closest('.cs-group > li'), g = el.closest('.cs-group');
          [...g.children].forEach((k) => { if (k !== li) k.style.display = 'none'; });
          const sg = el.closest('.cs-suggest');
          if (sg) [...sg.children].forEach((k) => { if (!k.contains(el)) k.style.display = 'none'; });
          el = g;
        }
        /* nur das Ziel zeigen: alles andere unsichtbar, Gründe der Vorfahren bleiben */
        const st = document.createElement('style'); st.textContent = '.cs-page.is-top *{visibility:hidden}'; document.head.append(st);
        el.style.visibility = 'visible'; el.querySelectorAll('*').forEach((k) => { if (getComputedStyle(k).visibility === 'hidden') k.style.visibility = 'visible'; });
        el.scrollIntoView({ block: 'center' });
        const e = el.getBoundingClientRect(); return { x: e.left, y: e.top, width: e.width, height: e.height };
      }, { x: sel, card });
      await p.waitForTimeout(150);
      const m = 8;
      return (await p.screenshot({ clip: { x: Math.max(0, r.x - m), y: Math.max(0, r.y - m), width: Math.min(375, r.width + 2 * m), height: r.height + 2 * m } })).toString('base64');
    };
    const sets = [];
    for (const d of DIRS) sets.push({ d, imgs: [
      await clip(`${d.k}/index.html#paper/home`, d.k === 'b' ? '.cs-page.is-top .cs-topbar__title' : '.cs-page.is-top .cs-largetitle h1', false),
      await clip(`${d.k}/index.html#paper/home`, '.cs-page.is-top .cs-group .cs-row', true),
      await clip(`${d.k}/index.html#paper/home/suggest:paper`, '.cs-page.is-top .cs-suggest__actions', true),
    ] });
    /* Ausschnitte in Gerätepixeln (2×) untereinander auf dem Seitengrund; alle drei Bilder gleich hoch (das höchste zählt) */
    const q = await b.newPage({ viewport: { width: 760, height: 400 } });
    const html = (d, imgs, H) => `<html><body style="margin:0;background:${d.page};width:760px;${H ? `height:${H}px;` : ''}padding:16px;box-sizing:border-box;display:grid;align-content:start;gap:14px;justify-items:start;overflow:hidden">${imgs.map((i) => `<img src="data:image/png;base64,${i}">`).join('')}</body></html>`;
    let H = 0;
    for (const { d, imgs } of sets) { await q.setContent(html(d, imgs)); await q.waitForTimeout(50); H = Math.max(H, await q.evaluate(() => Math.ceil(document.body.scrollHeight))); }
    await q.setViewportSize({ width: 760, height: H });
    for (const { d, imgs } of sets) { await q.setContent(html(d, imgs, H)); await q.waitForTimeout(100); fs.writeFileSync(path.join(DIR, 'img', `detail-${d.k}.png`), await q.screenshot()); }
    await q.close();
    console.log(`Detailbilder 760×${H} (width/height in vergleich.js nachziehen)`);
    await ctx.close();
  }
  if (want('bausteine')) {
    /* Runde 9 (EI 3): app-eigene Bausteine in zwei Richtungen nebeneinander (A Ruhig links, E Energy rechts), je App 3–4
       Bilder für den Abschnitt „Das bleibt <App>, egal welche Richtung“: img/eigen-<app>-<baustein>.jpg (2×). Ausgeschnitten
       wird das ganze Element samt 8 px Seitengrund; Leisten und Kopfband sind ausgeblendet. */
    const PAIR = [['a', 'A Ruhig'], ['e', 'E Energy']];
    const panel = (t) => `[...document.querySelectorAll('.cs-page.is-top .om-pn')].find((e) => (e.querySelector('h2, .om-pn__label, header')?.textContent || '').trim().startsWith(${JSON.stringify(t)}))`;
    const ITEMS = [
      ['omni', 'woche', 'omni/home', panel('KW')],
      ['omni', 'tag', 'omni/home', panel('Der Tag')],
      ['omni', 'entscheiden', 'omni/home', "document.querySelector('.cs-page.is-top .om-pn--decide')"],
      ['omni', 'wetter', 'omni/home', panel('Wetter')],
      ['paper', 'kalenderblatt', 'paper/home', "document.querySelector('.cs-page.is-top .cs-pp-dueli')"],
      ['paper', 'blatt', 'paper/home/doc:p2', "document.querySelector('.cs-page.is-top .cs-pp-walk')"],
      ['paper', 'scannen', 'paper/scan', "document.querySelector('.cs-page.is-top .cs-pp-scan')"],
      ['finance', 'kennzahl', 'finance/home', "document.querySelector('.cs-page.is-top .cs-fin-kpi')"],
      ['finance', 'konten', 'finance/home', "document.querySelector('.cs-page.is-top .cs-fin-list')"],
      ['finance', 'diagramm', 'finance/ausgaben', "document.querySelector('.cs-page.is-top .cs-fin-cols')"],
    ];
    const ctx = await b.newContext({ viewport: { width: 402, height: 874 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
    const p = await ctx.newPage();
    const q = await b.newPage({ viewport: { width: 820, height: 400 }, deviceScaleFactor: 2 });
    for (const [app, key, route, find] of ITEMS) {
      const shots = [];
      for (const [k] of PAIR) {
        await p.goto('about:blank'); await p.goto(`${BASE}${k}/index.html#${route}`); await ready(p); await p.waitForTimeout(300);
        let r = await p.evaluate((f) => {
          const st = document.createElement('style');
          st.textContent = '.cs-tabbar, .cs-tabbar__acc, .cs-fab, .cs-topbar, .cs-toast { visibility: hidden !important; }';
          document.head.append(st);
          let el = (0, eval)(f);
          if (!el) return null;
          /* Konten: höchstens vier Zeilen der ersten Gruppe */
          if (el.matches('.cs-fin-list')) [...el.children].forEach((li, i) => { if (i > 3) li.style.display = 'none'; });
          document.documentElement.style.scrollBehavior = 'auto';
          el.setAttribute('data-as-target', '');
          el.scrollIntoView({ block: 'center', behavior: 'instant' });
          return true;
        }, find);
        if (!r) throw new Error(`Baustein ${app}/${key} in ${k} nicht gefunden`);
        r = {};
        await p.waitForTimeout(250); await ready(p);
        /* erst nach dem Scrollen messen (smooth scroll, Kopfband) */
        Object.assign(r, await p.evaluate(() => { const e = document.querySelector('[data-as-target]').getBoundingClientRect(); return { x: e.left, y: e.top, width: e.width, height: e.height }; }));
        if (r.y < 0 || r.y + r.height > 874) throw new Error(`Baustein ${app}/${key} in ${k} passt nicht ins Bild (${Math.round(r.y)}, ${Math.round(r.height)})`);
        const m = 8;
        const y = Math.max(0, r.y - m), hh = Math.min(874 - y, r.height + 2 * m);
        shots.push((await p.screenshot({ clip: { x: Math.max(0, r.x - m), y, width: Math.min(402, r.width + 2 * m), height: hh } })).toString('base64'));
      }
      await q.setContent(`<html><body style="margin:0;background:#fff;display:inline-grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:20px;padding:12px 16px 16px;font:600 14px/1.3 Inter,system-ui,sans-serif;color:#5b616b">${PAIR.map(([, l], i) => `<figure style="margin:0;display:grid;gap:6px;align-content:start"><span>${l}</span><img src="data:image/png;base64,${shots[i]}" style="display:block;width:${'{W}'}px;height:auto;border-radius:8px;box-shadow:0 0 0 1px rgb(0 0 0 / .1)"></figure>`).join('')}</body></html>`.replaceAll('{W}', '380'));
      await q.evaluate(() => Promise.all([...document.images].map((i) => i.decode())));
      const box = await q.evaluate(() => { const r = document.body.getBoundingClientRect(); return { width: Math.ceil(r.width), height: Math.ceil(r.height) }; });
      await q.setViewportSize({ width: 820, height: box.height }); await q.waitForTimeout(50);
      const out = path.join(DIR, 'img', `eigen-${app}-${key}.jpg`);
      fs.writeFileSync(out, await q.screenshot({ type: 'jpeg', quality: 82, clip: { x: 0, y: 0, ...box } }));
      console.log(`eigen-${app}-${key}.jpg ${box.width}×${box.height}`);
    }
    await q.close(); await ctx.close();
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
        await ready(p); await p.waitForTimeout(view === 'sheet' ? 700 : 200);
        await p.screenshot({ path: path.join(DIR, 'img', 'm', `${view}-${d.k}-${app}${farbe === 'ausgewogen' ? '' : `-${farbe}`}.jpg`), type: 'jpeg', quality: 66 });
      }
      await ctx.close();
    }));
  }
  await b.close(); server.close();
  console.log(`Bilder erzeugt, ${Math.round((Date.now() - t0) / 1000)} s (${JOBS} parallel)`);
})();
