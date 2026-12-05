/* Layout-Prüfung im Browser (page.evaluate): Überschneidungen und abgeschnittener Text.
   Geprüft werden sichtbare Text- und Steuerelemente (Buttons, Links, Chips, Labels, Überschriften, Textblätter).
   1. Überschneidung: zwei Elemente, die nicht ineinander verschachtelt sind und in derselben Ebene liegen
      (gleicher nächster fixed/sticky-Vorfahr bzw. dieselbe Seite im Stapel), schneiden sich um mehr als 1 px
      in beiden Richtungen. Text zählt mit seinen Glyphen-Rechtecken (Range), Steuerelemente mit ihrer Box.
      Ausnahmen nur für bewusst Gestapeltes: Badges auf Icons, Seiten-Nummern auf Dokument-Miniaturen,
      Elemente mit data-overlap-ok.
   2. Überlauf: Text, der seinen Block breiter macht als dessen Box (scrollWidth > clientWidth), ohne Ellipse,
      Zeilenbegrenzung oder Scroller; und Text, der von einem Vorfahren mit overflow hidden ungewollt
      abgeschnitten wird (nicht in Scrollern, nicht in Ellipse-Zeilen). */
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
      if (cs.position === 'fixed' || cs.position === 'sticky' || n.matches('.cs-page, .cs-sheet, .cs-menu, .cs-toast, dialog, [role="dialog"], [role="menu"], .cs-popover')) return n;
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
  return [...new Set(out)];
}
module.exports = { layoutChecks };
