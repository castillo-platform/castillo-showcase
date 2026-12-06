/* Layout-Prüfung im Browser (page.evaluate): Überschneidungen und abgeschnittener Text.
   Geprüft werden sichtbare Text- und Steuerelemente (Buttons, Links, Chips, Labels, Überschriften, Textblätter).
   1. Überschneidung: zwei Elemente, die nicht ineinander verschachtelt sind und in derselben Ebene liegen
      (gleicher nächster fixed/sticky-Vorfahr bzw. dieselbe Seite im Stapel), schneiden sich um mehr als 1 px
      in beiden Richtungen. Text zählt mit seinen Glyphen-Rechtecken (Range), Steuerelemente mit ihrer Box.
      Ausnahmen nur für bewusst Gestapeltes: Badges auf Icons, Seiten-Nummern auf Dokument-Miniaturen,
      Elemente mit data-overlap-ok.
   2. Überlauf: Text, der seinen Block breiter macht als dessen Box (scrollWidth > clientWidth), ohne Ellipse,
      Zeilenbegrenzung oder Scroller; und Text, der von einem Vorfahren mit overflow hidden ungewollt
      abgeschnitten wird (nicht in Scrollern, nicht in Ellipse-Zeilen).
   3. Innenabstand (Runde 9, Rückmeldung Nik „zahle zu nahe“): Die Glyphen eines Textes liegen mindestens 8 px vom
      Innenrand des nächsten Vorfahren mit sichtbarer Fläche (Hintergrund, der sich vom Grund dahinter abhebt) oder
      sichtbarem Rahmen (Border, Kontur per box-shadow). Abstandsraster 4/8. Ausnahmen nur Badges, Zähler-Blasen und
      Segment-Labels.
   4. Radien über 12 px an Flächen (Ausnahmen siehe unten). D (iOS 26) und E (M3 Expressive) bis 28 wie ihre Originale.
   5. Pillen-Knöpfe (Radius ≥ Höhe/2 an Knöpfen, Chips, Tags; erlaubt nur Avatar, Schalter, Badge, schwebende Leisten D/E,
      Glas-Kopfknöpfe D). D folgt iOS 26: Knöpfe, Chips, Segment und Suche als Kapsel erlaubt; E: M3-Knöpfe als Pille.
   6. A, B, C, F: höchstens vier Schriftgrössen pro Sicht (Tab-Beschriftung ausgenommen). D und E: jede Grösse aus der
      Skala des Originals (D Apple HIG, E Material 3 Expressive), statt der Vierer-Regel (Owner-Entscheid Runde 9).
   7. Farbige Balken links (Border, inset-Schatten, ::before-Streifen).
   8. Funkel-Symbol (Klassen- oder Pfadname sparkle, ✨). */
function layoutChecks() {
  const out = [];
  const STACKED = '.cs-sr, .cs-swipe__acts, .cs-swipe__done, .cs-badge, .cs-thumb__count, .cs-doc__count, [data-overlap-ok], .cs-tab__badge, .mk-badge, .cs-skip, .sr-only, .cs-visually-hidden';
  /* Steuerelemente zählen mit ihrer Box; Überschriften und Labels mit ihren Glyphen (Textdurchgang unten) */
  const CTRL = 'button, a[href], [role="button"], [role="tab"], input, select, textarea, summary';
  const vw = innerWidth;
  const hiddenBy = (el) => {
    for (let n = el; n && n.nodeType === 1; n = n.parentElement) {
      const cs = getComputedStyle(n);
      if (cs.display === 'none' || cs.visibility === 'hidden' || cs.visibility === 'collapse' || parseFloat(cs.opacity) < 0.05) return true;
      if (n.hidden || n.getAttribute('aria-hidden') === 'true' && n.matches('.cs-page, .cs-sheet-layer, [data-kind]')) return true;
      if (cs.clipPath && cs.clipPath !== 'none' && n.getBoundingClientRect().width <= 1) return true;
    }
    return false;
  };
  /* sichtbarer Ausschnitt: Schnitt mit allen Vorfahren, die nicht sichtbar überlaufen lassen */
  const clipRect = (el, r, self) => {
    let x1 = r.left, y1 = r.top, x2 = r.right, y2 = r.bottom;
    for (let n = self ? el : el.parentElement; n && n !== document.documentElement; n = n.parentElement) {
      const cs = getComputedStyle(n);
      if (cs.overflowX !== 'visible' || cs.overflowY !== 'visible' || cs.contain.includes('paint')) {
        const b = n.getBoundingClientRect();
        if (cs.overflowX !== 'visible') { x1 = Math.max(x1, b.left); x2 = Math.min(x2, b.right); }
        if (cs.overflowY !== 'visible') { y1 = Math.max(y1, b.top); y2 = Math.min(y2, b.bottom); }
      }
      if (cs.position === 'fixed') break;
    }
    return x2 - x1 > 0.5 && y2 - y1 > 0.5 ? { l: x1, t: y1, r: x2, b: y2 } : null;
  };
  /* Ebene: nächster Vorfahr mit fixed/sticky/absolut gestapeltem Inhalt; Seiten im Navigationsstapel getrennt */
  const layerOf = (el) => {
    for (let n = el; n; n = n.parentElement) {
      const cs = getComputedStyle(n);
      if (cs.position === 'fixed' || cs.position === 'sticky' || n.matches('.cs-page, .cs-topbar, .cs-tabbar, .cs-sheet, .cs-menu, .cs-toast, dialog, [role="dialog"], [role="menu"], .cs-popover')) return n;
    }
    return document.body;
  };
  const textRects = (el) => {
    const rects = [];
    for (const t of el.childNodes) {
      if (t.nodeType !== 3 || !t.textContent.trim()) continue;
      const rg = document.createRange(); rg.selectNodeContents(t);
      /* Glyphen statt Inhaltsbereich: oben und unten je 12 % der Zeilenbox abziehen (Ober- und Unterlänge) */
      for (const r of rg.getClientRects()) if (r.width > 0.5 && r.height > 0.5) { const d = r.height * 0.12; rects.push({ left: r.left, right: r.right, top: r.top + d, bottom: r.bottom - d }); }
    }
    return rects;
  };
  const name = (el) => {
    const t = (el.getAttribute('aria-label') || el.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 32);
    const c = typeof el.className === 'string' ? el.className.split(' ').filter(Boolean)[0] : '';
    return `${el.tagName.toLowerCase()}${c ? '.' + c : ''}${t ? ` „${t}“` : ''}`;
  };
  const items = [];
  const seen = new Set();
  const consider = (el, kind) => {
    if (seen.has(el) || el.closest(STACKED) || el.closest('[inert]') || hiddenBy(el)) return;
    seen.add(el);
    const raw = kind === 'text' ? textRects(el) : [el.getBoundingClientRect()];
    const clipped = raw.map((r) => clipRect(el, r, kind === 'text')).filter(Boolean);
    /* ragt seitlich aus dem Fenster (kein Scroller dazwischen, der es zuschneidet) */
    const out1 = clipped.find((r) => r.r > vw + 1 || r.l < -1);
    if (out1 && out1.b > 0 && out1.t < innerHeight * 4) out.push(`ragt aus dem Fenster (${Math.round(out1.l)}–${Math.round(out1.r)} von ${vw} px): ${name(el)}`);
    const rects = clipped.filter(Boolean)
      .map((r) => ({ l: Math.max(r.l, 0), t: r.t, r: Math.min(r.r, vw), b: r.b })).filter((r) => r.r - r.l > 0.5);

    if (rects.length) items.push({ el, rects, layer: layerOf(el), kind });
  };
  for (const el of document.querySelectorAll(CTRL)) consider(el, 'ctrl');
  for (const el of document.body.querySelectorAll('*')) if (!el.matches('script, style, svg *, template') && textRects(el).length) consider(el, 'text');
  /* Überschneidungen */
  const found = new Set();
  for (let i = 0; i < items.length; i++) for (let j = i + 1; j < items.length; j++) {
    const A = items[i], B = items[j];
    if (A.layer !== B.layer || A.el.contains(B.el) || B.el.contains(A.el)) continue;
    let hit = null;
    for (const a of A.rects) { for (const b of B.rects) { const w = Math.min(a.r, b.r) - Math.max(a.l, b.l), h = Math.min(a.b, b.b) - Math.max(a.t, b.t); if (w > 1 && h > 1) { hit = [w, h]; break; } } if (hit) break; }
    if (!hit) continue;
    /* Steuerelement mit Text daneben: nur zählen, wenn der Text nicht in diesem Steuerelement liegt (bereits ausgeschlossen) */
    const k = `Überschneidung ${name(A.el)} × ${name(B.el)} (${Math.round(hit[0])}×${Math.round(hit[1])} px)`;
    if (!found.has(k)) { found.add(k); out.push(k); }
  }
  /* Notumbruch: ein Wort passt nicht in die Breite und wird von overflow-wrap/word-break mitten im Wort zerbrochen
     (ohne Trennstrich). Silbentrennung (hyphens, weiches Trennzeichen) ist erlaubt. Probe: overflow-wrap und
     word-break kurz auf normal; läuft der Block dann über, war der Umbruch ein Notumbruch. */
  for (const { el, kind } of items) {
    if (kind !== 'text') continue;
    const cs = getComputedStyle(el);
    if (cs.display === 'inline' || cs.display === 'contents' || el.clientWidth === 0) continue;
    if (cs.overflowWrap === 'normal' && !/break-(all|word)/.test(cs.wordBreak)) continue;
    const ow = el.style.overflowWrap, wb = el.style.wordBreak;
    el.style.overflowWrap = 'normal'; el.style.wordBreak = 'normal';
    const over = el.scrollWidth > el.clientWidth + 1;
    el.style.overflowWrap = ow; el.style.wordBreak = wb;
    if (over) out.push(`Wort passt nicht in die Breite (Notumbruch, ${el.clientWidth} px): ${name(el)}`);
  }
  /* Überlauf und Abschneiden */
  for (const { el, kind } of items) {
    if (kind !== 'text') continue;
    const cs = getComputedStyle(el);
    if (cs.display === 'inline' || cs.display === 'contents') continue;
    const ell = cs.textOverflow === 'ellipsis' || cs.webkitLineClamp !== 'none' && cs.webkitLineClamp !== '';
    const scroller = /auto|scroll/.test(cs.overflowX);
    /* Überlauf an den sichtbaren Glyphen messen (Screenreader-Text zählt nicht) */
    if (!ell && !scroller && el.clientWidth > 0 && el.scrollWidth > el.clientWidth + 1) {
      const box = el.getBoundingClientRect(), padR = parseFloat(cs.paddingRight) + parseFloat(cs.borderRightWidth), padL = parseFloat(cs.paddingLeft) + parseFloat(cs.borderLeftWidth);
      const tw = document.createTreeWalker(el, NodeFilter.SHOW_TEXT); let maxR = -Infinity, minL = Infinity;
      for (let t = tw.nextNode(); t; t = tw.nextNode()) {
        if (!t.textContent.trim() || t.parentElement.closest(STACKED)) continue;
        const rg = document.createRange(); rg.selectNodeContents(t);
        for (const r of rg.getClientRects()) if (r.width > 0.5) { maxR = Math.max(maxR, r.right); minL = Math.min(minL, r.left); }
      }
      if (maxR > box.right - padR + 1 || minL < box.left + padL - 1) out.push(`Text läuft über (${Math.round(maxR - minL)} px Text in ${el.clientWidth} px): ${name(el)}`);
    }
    if (!ell && (cs.overflowY === 'hidden' || cs.overflowY === 'clip') && el.scrollHeight > el.clientHeight + 2 && el.clientHeight > 0) out.push(`Text abgeschnitten (Höhe ${el.scrollHeight} > ${el.clientHeight} px): ${name(el)}`);
    /* von einem Vorfahren abgeschnitten (kein Scroller, keine Ellipse): Glyphen ragen aus der sichtbaren Box */
    if (!ell) for (let n = el.parentElement; n && n !== document.body; n = n.parentElement) {
      const ns = getComputedStyle(n);
      if (/auto|scroll/.test(ns.overflowX + ns.overflowY) || ns.position === 'fixed') break;
      if (ns.overflowX === 'hidden' || ns.overflowX === 'clip' || ns.overflowY === 'hidden' || ns.overflowY === 'clip') {
        if (ns.textOverflow === 'ellipsis' || (ns.webkitLineClamp !== 'none' && ns.webkitLineClamp !== '')) break;
        const b = n.getBoundingClientRect();
        const cut = textRects(el).some((r) => r.right > b.right + 1.5 || r.left < b.left - 1.5 || r.bottom > b.bottom + 2 || r.top < b.top - 2);
        if (cut && b.width > 4 && b.height > 4) out.push(`Text abgeschnitten durch ${name(n)}: ${name(el)}`);
        break;
      }
    }
  }
  /* Innenabstand */
  const PAD_OK = '.cs-badge, .cs-agenda__now, .mk-dir b, .cs-tab__badge, .cs-thumb__pages, .cs-sidenav__count, .mk-badge, .cs-thumb__count, .cs-doc__count, .cs-count-bubble, [data-pad-ok], .cs-segment, .cs-seg, .vg-seg, .mk-seg, .cs-protoswitch__seg, [role="radiogroup"] > *, .vg-badge, .cs-main > .cs-tabbar .cs-tab'; /* Tab-Pille der schwebenden Leiste (D/E): Beschriftung 11/12 px wie iOS 26 knapp an der Pille */
  const rgba = (c) => { const m = c && c.match(/rgba?\(([\d.]+),\s*([\d.]+),\s*([\d.]+)(?:,\s*([\d.]+))?\)/); return m ? [+m[1], +m[2], +m[3], m[4] == null ? 1 : +m[4]] : null; };
  const bgBehind = (n) => { for (let p = n.parentElement; p; p = p.parentElement) { const c = rgba(getComputedStyle(p).backgroundColor); if (c && c[3] > 0.02) return c; } return [255, 255, 255, 1]; };
  const differs = (a, b) => Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) + Math.abs(a[2] - b[2]) > 6;
  const boxOf = (el) => {
    for (let n = el.parentElement === null ? null : el; n && n !== document.body && n !== document.documentElement; n = n.parentElement) {
      const cs = getComputedStyle(n);
      if (n.matches('.cs-page, .cs-app, .cs-main, .cs-scroll, .cs-sheet-layer, .mk, .mk-stage, .mk-device, main, header, section, body') && !n.matches('.cs-sheet')) continue;
      const bw = ['Top', 'Right', 'Bottom', 'Left'].map((k) => (cs[`border${k}Style`] !== 'none' && rgba(cs[`border${k}Color`])?.[3] > 0.05 ? parseFloat(cs[`border${k}Width`]) : 0));
      const ring = cs.boxShadow !== 'none' && /(?:^|,)\s*(?:inset\s+)?(?:rgba?\([^)]*\)\s+)?0px 0px 0px [0-9.]+px|0px 0px 0px [0-9.]+px/.test(cs.boxShadow);
      const c = rgba(cs.backgroundColor);
      const fill = c && c[3] > 0.05 && differs(c, bgBehind(n));
      /* Rahmen nur, wenn er die Box ringsum zeichnet; eine einzelne Trennlinie (border-top) ist keine Box */
      if (fill || ring || bw.every((w) => w > 0) || (cs.backgroundImage !== 'none' && !cs.backgroundImage.includes('gradient'))) {
        const r = n.getBoundingClientRect();
        if (r.width < 2 || r.height < 2) continue;
        return { n, l: r.left + bw[3], t: r.top + bw[0], r: r.right - bw[1], b: r.bottom - bw[2] };
      }
    }
    return null;
  };
  for (const { el, kind, rects } of items) {
    if (kind !== 'text' || el.closest(PAD_OK)) continue;
    const box = boxOf(el); if (!box || box.n.closest(PAD_OK)) continue;
    /* Glyphen-Box: senkrecht ohne Ober- und Unterlänge (textRects), waagrecht sichtbarer Ausschnitt */
    const raw = textRects(el);
    /* Scroller zwischen Text und Box: dessen Kanten verschieben sich mit dem Inhalt, dort zählt nur der Abstand quer dazu */
    let scrollX = false, scrollY = false;
    for (let n = el.parentElement; n && n !== box.n; n = n.parentElement) { const ns = getComputedStyle(n); if (/auto|scroll/.test(ns.overflowX)) scrollX = true; if (/auto|scroll/.test(ns.overflowY)) scrollY = true; }
    let worst = null;
    for (let i = 0; i < raw.length; i++) {
      const g = raw[i], v = rects[Math.min(i, rects.length - 1)];
      /* Zeilen unter der letzten sichtbaren Zeile sind per Zeilenbegrenzung (line-clamp) verborgen und zählen nicht */
      if (i >= rects.length && rects.length && g.top >= rects[rects.length - 1].b - 1) continue;
      const l = Math.max(g.left, v ? v.l : g.left), r = Math.min(g.right, v ? v.r : g.right);
      if (r - l < 1 || g.bottom < 0 || g.top > innerHeight) continue;
      /* nur Seiten zählen, an denen die Box sichtbar ist (nicht vom Fenster abgeschnitten) */
      const d = [box.l >= 0 && !scrollX ? l - box.l : 99, box.r <= vw && !scrollX ? box.r - r : 99, scrollY ? 99 : g.top - box.t, scrollY ? 99 : box.b - g.bottom];
      const m = Math.min(...d);
      if (m < 7.5 && (!worst || m < worst)) worst = m;
    }
    if (worst != null) out.push(`Text zu nah am Rand (${worst.toFixed(1)} px < 8) von ${name(box.n)}: ${name(el)}`);
  }
  /* 4. Radien (Runde 9, Rückmeldung Nik „nicht alles so rund“, Radius-Skala 0/4/6/10/12): kein border-radius über
     12 px an Flächen breiter als 64 px, in allen Richtungen. Ausnahmen Avatar, Badge, Schalter, Sheet (Oberkante 16,
     Unterkante konzentrisch zum Display) und die ausdrücklichen Vorbilder: schwebende Tab-Leiste von D/E samt Tabs
     und der Extended-FAB von E, in D die Glas-Kopfknöpfe als Kapsel (Kopfaktionen, Zurück) wie in iOS 26 (Phase C). */
  const apps = [...document.querySelectorAll('.cs-app')];
  const tok = (el, n) => getComputedStyle(el).getPropertyValue(n).trim();
  const visBox = (el, cs) => (rgba(cs.backgroundColor)?.[3] > 0.05) || (cs.boxShadow !== 'none' && !/^rgba\(0, 0, 0, 0\)/.test(cs.boxShadow)) || ['Top', 'Right', 'Bottom', 'Left'].some((k) => parseFloat(cs[`border${k}Width`]) > 0 && cs[`border${k}Style`] !== 'none' && rgba(cs[`border${k}Color`])?.[3] > 0.05) || (cs.backgroundImage !== 'none');
  const radOf = (cs) => Math.max(...['TopLeft', 'TopRight', 'BottomLeft', 'BottomRight'].map((k) => parseFloat(cs[`border${k}Radius`]) || 0));
  const RAD_BASE = '.cs-avatar, .cs-badge, .cs-switch, .cs-switch *, .cs-appicon, .cs-sheet, .cs-sheet *, .cs-check, .cs-dot, .cs-initials, [data-radius-ok]';
  for (const app of apps) {
    const chromeV = tok(app, '--cs-v-chrome'), actionV = tok(app, '--cs-v-action');
    /* D = iOS 26 wie das Original (--cs-v-ios: on), E = M3 Expressive (--cs-v-chrome: float) */
    const ios = tok(app, '--cs-v-ios') === 'on', m3 = chromeV === 'float';
    const floatBar = chromeV === 'glass' || chromeV === 'float';
    const OK = RAD_BASE + (floatBar ? ', .cs-main > .cs-tabbar, .cs-main > .cs-tabbar *, .cs-main > .cs-tabbar__acc, .cs-main > .cs-tabbar__acc *' : '') /* D: Glas-Suche steht neben der Leiste (app.js accOutside) */ + (chromeV === 'glass' ? ', .cs-topbar__actions, .cs-back' : '') + (actionV === 'fab' ? ', .cs-largetitle .cs-capsule, .cs-largetitle .cs-capsule *' : '') + (chromeV === 'float' ? ', .cs-btn, .cs-icon-button' : ''); /* E: M3-Pillen und tonale Kreisknöpfe */
    const seenR = new Set();
    for (const el of app.querySelectorAll('*')) {
      if (el.matches(OK) || hiddenBy(el)) continue;
      const cs = getComputedStyle(el), r = el.getBoundingClientRect();
      if (r.height < 2) continue;
      const rad = radOf(cs), radEff = Math.min(rad, r.height / 2, r.width / 2); /* sichtbarer Radius: 999 an einer 44er-Kapsel ist 22 */
      const vis = visBox(el, cs) || el.matches('img, svg');
      /* E Energy (Owner Phase C): M3-Formskala bis xl 28 an Flächen, Knöpfe als Pillen erlaubt; alle anderen Richtungen ≤ 12 */
      if (r.width > 64 && (m3 || ios ? radEff : rad) > (m3 || ios ? 28.5 : 12.5) && vis) { const k = `Radius ${Math.round(Math.min(rad, r.height / 2))} px > 12 an ${Math.round(r.width)} px breiter Fläche: ${name(el)}`.replace(/ „.*“/, ''); if (!seenR.has(k)) { seenR.add(k); out.push(k); } }
      /* 5. Pillen-Knöpfe: Knopf, Chip, Kapsel, Segment-Daumen oder Status-Tag mit Radius ≥ Höhe/2 (vollrund) */
      if (!(chromeV === 'float' && el.matches('.cs-btn, .cs-btn *, .cs-pp-textbtn')) && !ios && el.matches('button, a.cs-btn, [role="button"], .cs-btn, .cs-chip__pill, .cs-capsule__pill, .cs-segment__thumb, .cs-status, .cs-pill, .cs-loading, .cs-platform, .cs-toast') && vis && r.height >= 16 && r.width >= 24 && rad >= r.height / 2 - 0.5) {
        const k = `Pillen-Knopf (Radius ${Math.round(Math.min(rad, r.height / 2))} bei ${Math.round(r.height)} px Höhe): ${name(el)}`.replace(/ „.*“/, '');
        if (!seenR.has(k)) { seenR.add(k); out.push(k); }
      }
    }
    /* 6. Typo-Skala: höchstens vier Schriftgrössen pro Sicht (oberste Seite; offenes Sheet als eigene Sicht).
       Ausgenommen Tab-Leiste, Seitenleiste, Badges, Seitenzahl auf Miniaturen, Grafik-Beschriftung (aria-hidden),
       Screenreader-Text und das Bausteine-Kit (zeigt die Skala absichtlich). Der grosse Titel schrumpft bei Platznot
       wie in iOS und zählt mit dem Nennwert der Richtung (34). */
    const views = [app.querySelector('.cs-page.is-top') || app.querySelector('.cs-page:last-of-type'), app.querySelector('.cs-sheet-layer:not([hidden]) .cs-sheet')].filter(Boolean);
    const SIZE_SKIP = '.cs-tabbar, .cs-sidenav, .cs-badge, .cs-agenda__now, .cs-thumb__pages, .cs-sidenav__count, .cs-sr, [aria-hidden="true"], .cs-kit, svg, .cs-menu-layer';
    /* Nur in der Grundgrösse: mit grösserer Systemschrift (Textgröße +2) skalieren die Stufen nicht alle mit */
    const baseText = Math.abs(parseFloat(getComputedStyle(document.documentElement).fontSize) - 16) < 0.5;
    for (const v of baseText ? views : []) {
      if (v.querySelector('.cs-kit')) continue;
      const sizes = new Map();
      /* Nennwert des grossen Titels der Richtung (34; Token, falls eine Richtung ihn ändert): ein geschrumpfter Titel zählt als dieser Wert */
      const ltProbe = document.createElement('span'); ltProbe.style.fontSize = 'var(--cs-font-size-large-title)'; v.append(ltProbe);
      const ltSize = Math.round(parseFloat(getComputedStyle(ltProbe).fontSize) * 2) / 2 || 34; ltProbe.remove();
      const tw = document.createTreeWalker(v, NodeFilter.SHOW_TEXT);
      for (let t = tw.nextNode(); t; t = tw.nextNode()) {
        const pe = t.parentElement;
        if (!t.textContent.trim() || !pe || pe.closest(SIZE_SKIP) || (v !== pe.closest('.cs-sheet') && pe.closest('.cs-sheet')) || hiddenBy(pe)) continue;
        const rr = pe.getBoundingClientRect(); if (rr.width < 1 || rr.height < 1 || rr.bottom < 0 || rr.top > innerHeight) continue;
        let fs = Math.round(parseFloat(getComputedStyle(pe).fontSize) * 2) / 2;
        if (pe.closest('.cs-largetitle h1') && fs >= 22 && fs < ltSize) fs = ltSize;
        if (!sizes.has(fs)) sizes.set(fs, name(pe));
      }
      /* D und E: Grössen aus der Skala des Originals. HIG: Large Title 34, Title 1–3 28/22/20, Body 17, Callout 16,
         Subhead 15, Footnote 13, Caption 12/11. M3 Expressive: Display 57/45/36, Headline 32/28/24, Title 22/16/14,
         Body 16/14/12, Label 14/12/11; dazu der grosse Titel der Richtung (34, 30 unter 370 px) und die Kennzahl-Einheit 22. */
      const SCALE = ios ? [34, 28, 22, 20, 17, 16, 15, 13, 12, 11] : m3 ? [57, 45, 36, 34, 32, 30, 28, 24, 22, 16, 14, 12, 11] : null;
      if (SCALE) {
        const off = [...sizes.entries()].filter(([k]) => !SCALE.some((x) => Math.abs(x - k) < 0.6));
        if (off.length) out.push(`Schriftgrösse ausserhalb der ${ios ? 'HIG' : 'M3'}-Skala (${off.map(([k]) => k).join(' / ')} px): ${off.map(([k, n]) => `${k}: ${n}`).join('; ').slice(0, 260)}`);
        continue;
      }
      if (sizes.size > 4) out.push(`Mehr als 4 Schriftgrössen in einer Sicht (${[...sizes.keys()].sort((x, y) => y - x).join(' / ')} px): ${[...sizes.entries()].map(([k, n]) => `${k}: ${n}`).join('; ').slice(0, 260)}`);
    }
    /* 7. Linke Farbbalken: Kante links ≥ 2 px in Farbe (Border, inset-Schatten oder ::before-Streifen) an Hinweisen und Karten */
    const colored = (c) => { const x = rgba(c); return x && x[3] > 0.3 && (Math.max(x[0], x[1], x[2]) - Math.min(x[0], x[1], x[2]) > 24); };
    for (const el of app.querySelectorAll('*')) {
      if (hiddenBy(el)) continue;
      const cs = getComputedStyle(el), r = el.getBoundingClientRect();
      if (r.height < 16 || r.width < 40) continue;
      const bl = parseFloat(cs.borderLeftWidth), br = parseFloat(cs.borderRightWidth);
      let bar = bl >= 2 && cs.borderLeftStyle !== 'none' && br < bl && colored(cs.borderLeftColor);
      const m = cs.boxShadow !== 'none' && cs.boxShadow.match(/(rgba?\([^)]*\))\s+([\d.]+)px\s+0px\s+0px(?:\s+0px)?\s+inset/);
      if (m && parseFloat(m[2]) >= 2 && colored(m[1])) bar = true;
      for (const ps of ['::before', '::after']) {
        const p = getComputedStyle(el, ps);
        if (!p.content || p.content === 'none' || p.content === 'normal' || p.position !== 'absolute') continue;
        const w = parseFloat(p.width), h = parseFloat(p.height);
        if (w >= 2 && w <= 6 && h >= 16 && parseFloat(p.left) <= 2 && (colored(p.backgroundColor) || (parseFloat(p.borderLeftWidth) >= 2 && colored(p.borderLeftColor)))) bar = true;
      }
      if (bar) out.push(`Farbbalken links: ${name(el)}`.replace(/ „.*“/, ''));
    }
    /* 8. Funkel-Symbol für KI: Klassen-, Id- oder Symbolname „sparkle“, Funkel-Zeichen im Text, Lucide-Pfad */
    for (const el of app.querySelectorAll('[class*="sparkle" i], [id*="sparkle" i], use[href*="sparkle" i], [data-icon*="sparkle" i], path[d^="M9.937 15.5"]')) if (!hiddenBy(el)) out.push(`Funkel-Symbol: ${name(el)}`);
    if (/[✨✦✧\u{1F31F}]/u.test(app.textContent)) out.push('Funkel-Zeichen im Text');
  }
  return [...new Set(out)];
}
module.exports = { layoutChecks };
