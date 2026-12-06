/* Vergleichsseite: Karten je Richtung (aus brand.js) und Matrix 6 Richtungen × 3 Apps.
   Die Matrix zeigt statische Bilder (tools/assets.js); erst ein Tipp startet den Prototyp als iframe, höchstens einer gleichzeitig.
   Unter 720 px: App-Umschalter und die sechs Richtungen nebeneinander per Scroll-Snap. */
(() => {
  'use strict';
  const THEMES = window.CsBrand.THEMES;
  const APPS = ['paper', 'finance', 'omni'];
  const NAMES = { paper: 'Paper', finance: 'Finance', omni: 'Omni' };
  const VIEWS = {
    start: { paper: 'paper/home', finance: 'finance/home', omni: 'omni/home' },
    list: { paper: 'paper/list', finance: 'finance/list', omni: 'omni/mail' },
    detail: { paper: 'paper/home/doc:p2', finance: 'finance/list/booking:1', omni: 'omni/mail/mail:m2' },
    sheet: { paper: 'paper/home', finance: 'finance/home', omni: 'omni/home' },
    suggest: { paper: 'paper/home/suggest:paper', finance: 'finance/home/suggest:finance', omni: 'omni/home/suggest:omni' },
  };
  const LABEL = { start: 'Start', list: 'Liste', detail: 'Detail', sheet: 'Mehr-Menü', suggest: 'KI-Vorschlag' };
  const V = '?v=11';
  const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const full = '<svg class="vg-i" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 3H5a2 2 0 0 0-2 2v3"/><path d="M21 8V5a2 2 0 0 0-2-2h-3"/><path d="M3 16v3a2 2 0 0 0 2 2h3"/><path d="M16 21h3a2 2 0 0 0 2-2v-3"/></svg>';
  const play = '<svg class="vg-i" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4.5v15l12-7.5z"/></svg>';

  /* Karten: A bis C in #vgCards, D und E (set 2, Runde 9) in #vgCards2, F Kombi (set 3) in #vgCards3 */
  const card = (t) => `<li class="vg-card">
    <img class="vg-card__hero" src="img/hero-${t.key}.jpg${V}" width="390" height="520" alt="Richtung ${t.key.toUpperCase()} ${esc(t.name)}: Paper-Start auf dem iPhone">
    <div class="vg-card__body">
      <h3><span class="vg-badge">${t.key.toUpperCase()}</span> ${esc(t.name)}</h3>
      ${t.model ? `<p class="vg-card__model">${t.set === 3 ? 'Herkunft' : 'Vorbild'}: ${esc(t.model)}</p>` : ''}
      <p>${esc(t.character)}</p>
      <ul class="vg-points">${t.points.map((p) => `<li>${esc(p)}</li>`).join('')}</ul>
      ${t.origin ? `<dl class="vg-origin">${t.origin.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl><p class="vg-origin__left">${esc(t.left)}</p>` : ''}
      <figure class="vg-detail"><img src="img/detail-${t.key}.png${V}" width="760" height="756" alt="Ausschnitt bei 2×: Titel, Zeile und Knopf in Richtung ${t.key.toUpperCase()}" loading="lazy"><figcaption>Titel, Zeile, Knopf bei 2×</figcaption></figure>
      <div class="vg-card__actions">
        <div class="vg-try"><a class="vg-btn" href="${t.key}/index.html">${full}Ausprobieren</a><p class="vg-try__hint">Auf dem iPhone: Teilen → Zum Home-Bildschirm.</p></div>
        <img class="vg-qr" src="img/qr-${t.key}.svg" width="88" height="88" alt="QR-Code zu Richtung ${t.key.toUpperCase()} fürs iPhone">
      </div>
    </div>
  </li>`;
  document.getElementById('vgCards').innerHTML = THEMES.filter((t) => !t.set).map(card).join('');
  const more = document.getElementById('vgCards2');
  if (more) more.innerHTML = THEMES.filter((t) => t.set === 2).map(card).join('');
  /* F Kombi (set 3): eigene breite Karte als Mischung, mit Herkunft je Eigenschaft */
  const kombi = document.getElementById('vgCards3');
  if (kombi) kombi.innerHTML = THEMES.filter((t) => t.set === 3).map(card).join('');

  /* Matrix */
  const box = document.getElementById('vgMatrix');
  const viewSeg = document.getElementById('vgViews');
  const appSeg = document.getElementById('vgApps');
  const narrow = matchMedia('(max-width: 720px)');
  const FARBEN = ['zurueckhaltend', 'ausgewogen', 'kraeftig'];
  const q0 = new URLSearchParams(location.search).get('farbe');
  let view = 'start', app = 'paper', farbe = FARBEN.includes(q0) ? q0 : 'ausgewogen';
  const fq = () => (farbe === 'ausgewogen' ? '' : `farbe=${farbe}`);
  const suffix = () => (farbe === 'ausgewogen' ? '' : `-${farbe}`);
  const src = (k, a) => { const q = [view === 'sheet' ? 'open=more' : '', fq()].filter(Boolean).join('&'); return `${k}/index.html${q ? `?${q}` : ''}#${VIEWS[view][a]}`; };
  const titleOf = (t, a) => `${NAMES[a]} in Richtung ${t.key.toUpperCase()} ${t.name}, Sicht ${LABEL[view]}, Farbe ${farbe.replace('ue', 'ü').replace('ae', 'ä')}`;
  /* Bild: Antippen startet den Prototyp (Maus und Finger). Die Bedienung für Tastatur und Screenreader ist der
     Live-Knopf unter dem Bild, damit kein Knopf auf dem Handybild liegt und die Tab-Leiste frei bleibt.
     Bilder laden sofort (kein loading=lazy): im seitlichen Wischen am iPhone soll keine Kachel leer erscheinen. */
  const shot = (t, a) => `<button class="vg-shot" type="button" data-k="${t.key}" data-app="${a}" tabindex="-1" aria-hidden="true"><img src="img/m/${view}-${t.key}-${a}${suffix()}.jpg${V}" width="390" height="844" alt="" decoding="async"></button>`;
  const cell = (t, a) => {
    const title = titleOf(t, a);
    return `<div class="vg-cell"><div class="vg-phone">${shot(t, a)}</div>
      <div class="vg-cell__bar"><button class="vg-live" type="button" data-k="${t.key}" data-app="${a}" aria-label="Live ansehen: ${esc(title)}">${play}Live</button>
      <a class="vg-phone__open" href="${t.key}/index.html${fq() ? `?${fq()}` : ''}#${VIEWS[view][a]}">${full}Vollbild<span class="vg-sr">: ${esc(title)}</span></a></div></div>`;
  };
  function draw() {
    if (narrow.matches) {
      box.innerHTML = `<div class="vg-snap">${THEMES.map((t) => `<div class="vg-snap__item"><p class="vg-snap__head"><span class="vg-badge">${t.key.toUpperCase()}</span>${esc(t.name)}</p>${cell(t, app)}</div>`).join('')}</div>`;
    } else {
      box.innerHTML = `<table class="vg-table"><caption class="vg-sr">Zeilen sind Richtungen, Spalten sind Apps, Sicht ${LABEL[view]}</caption>
        <thead><tr><td></td>${APPS.map((a) => `<th scope="col">${NAMES[a]}</th>`).join('')}</tr></thead>
        <tbody>${THEMES.map((t) => `<tr><th scope="row"><span class="vg-rowhead"><span class="vg-badge">${t.key.toUpperCase()}</span><span>${esc(t.name)}</span></span></th>${APPS.map((a) => `<td>${cell(t, a)}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
    }
  }
  /* Höchstens ein Live-Prototyp: der vorige wird wieder zum Bild */
  box.addEventListener('click', (e) => {
    const b = e.target.closest('.vg-shot, .vg-live'); if (!b) return;
    const ph = b.closest('.vg-cell').querySelector('.vg-phone');
    if (ph.querySelector('iframe')) return;
    const live = box.querySelector('.vg-phone iframe');
    if (live) { const c = live.closest('.vg-cell'); live.parentElement.innerHTML = shot(THEMES.find((t) => t.key === live.dataset.k), live.dataset.app); c.querySelector('.vg-live').setAttribute('aria-pressed', 'false'); }
    const t = THEMES.find((x) => x.key === b.dataset.k);
    b.closest('.vg-cell').querySelector('.vg-live').setAttribute('aria-pressed', 'true');
    ph.innerHTML = `<iframe src="${src(t.key, b.dataset.app)}" title="${esc(`${NAMES[b.dataset.app]} in Richtung ${t.key.toUpperCase()} ${t.name}, live`)}" data-k="${t.key}" data-app="${b.dataset.app}"></iframe>`;
    ph.querySelector('iframe').focus();
  });
  const press = (seg, b) => seg.querySelectorAll('button').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
  viewSeg.addEventListener('click', (e) => { const b = e.target.closest('button[data-view]'); if (!b) return; press(viewSeg, b); view = b.dataset.view; draw(); });
  const farbSeg = document.getElementById('vgFarben');
  farbSeg.querySelectorAll('button').forEach((x) => x.setAttribute('aria-pressed', String(x.dataset.farbe === farbe)));
  farbSeg.addEventListener('click', (e) => { const b = e.target.closest('button[data-farbe]'); if (!b) return; press(farbSeg, b); farbe = b.dataset.farbe; draw(); });
  appSeg.addEventListener('click', (e) => { const b = e.target.closest('button[data-app]'); if (!b) return; press(appSeg, b); app = b.dataset.app; draw(); });
  narrow.addEventListener('change', draw);
  draw();
})();
