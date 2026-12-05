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
    /* Hero 390×520 (Seitenverhältnis der Karten): an einer sauberen Grenze geschnitten. Alles, was die Höhe nur halb
       erreicht (Sektion, Karte, Kennzahlen), wird durch Seitengrund ersetzt, damit keine Zeile angeschnitten ist. */
    const HERO_H = 520;
    const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
    const h = await ctx.newPage();
    for (const [name, url] of [...DIRS.map((d) => [d.k, `${d.k}/index.html#paper/home`]), ['niiku', 'a/index.html?brand=niiku#paper/home']]) {
      await h.goto('about:blank'); await h.goto(BASE + url); await h.evaluate(() => document.fonts.ready); await h.waitForTimeout(500);
      await h.evaluate((H) => {
        const pg = document.querySelector('.cs-page.is-top');
        /* Blöcke: Kennzahlen, Vorschlag und die Inhalte der Startspalten; Sektionsköpfe zählen nicht (sie gehören zum Block darunter) */
        const blocks = [...pg.querySelectorAll('.cs-largetitle, .cs-stats, .cs-suggest-entry, .cs-start-grid > * > :not(.cs-section)')];
        const cut = Math.max(...blocks.map((e) => e.getBoundingClientRect().bottom).filter((y) => y <= H - 8));
        const bg = getComputedStyle(document.documentElement).backgroundColor;
        const cover = document.createElement('div');
        cover.style.cssText = `position:fixed;left:0;right:0;top:${Math.ceil(cut) + 2}px;height:${H}px;background:${bg};z-index:2147483647`;
        document.body.append(cover);
      }, HERO_H);
      await h.screenshot({ path: path.join(DIR, 'img', `hero-${name}.jpg`), type: 'jpeg', quality: 80, clip: { x: 0, y: 0, width: 390, height: HERO_H } });
    }
    await ctx.close();
  }
  if (want('details')) {
    /* Drei Ausschnitte je Richtung bei 2×: Titel (Paper-Eingang), erste Zeile „Fällig“, Knöpfe eines Vorschlags.
       Zeile und Knöpfe werden als ganze Karte freigestellt (andere Zeilen und Kartenteile ausgeblendet), damit der
       Ausschnitt keine Kante mitten in einer Fläche hat und nichts angeschnitten ist. Breite 375 (iPhone mini). */
    const ctx = await b.newContext({ viewport: { width: 375, height: 812 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true }); const p = await ctx.newPage();
    const clip = async (url, sel, card) => {
      await p.goto('about:blank'); await p.goto(BASE + url); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(450);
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
      await clip(`${d.k}/index.html#paper/home`, '.cs-page.is-top .cs-group .cs-row--thumb', true),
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
