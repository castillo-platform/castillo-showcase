/* Marken je App und Richtungen (Themes). glyph = gefülltes Logo für App-Icon und Kopf, logo = Kontur (Reserve). Läuft im Browser (global CsBrand) und in Node (require).
   Eine App liefert nur: Name, Seed-Farbe, Logo. Alles andere kommt aus dem System. */
(function (root, factory) {
  const B = factory();
  if (typeof module === 'object' && module.exports) module.exports = B; else root.CsBrand = B;
})(typeof self !== 'undefined' ? self : this, function () {
  const APPS = [
    { id: 'finance', name: 'Finance', seed: 'oklch(0.47 0.17 262)', note: 'Navy-Blau',
      glyph: '<rect x="4.25" y="12" width="3.9" height="7.5" rx="1.3"/><rect x="10.05" y="8" width="3.9" height="11.5" rx="1.3"/><rect x="15.85" y="4.5" width="3.9" height="15" rx="1.3"/>',
      logo: '<path d="M6 17v-4"/><path d="M12 17V9"/><path d="M18 17V6"/>' },
    { id: 'paper', name: 'Paper', seed: 'oklch(0.6 0.19 34)', note: 'Zinnober',
      glyph: '<path d="M7.5 3h6.2L19 8.3v11.2a1.5 1.5 0 0 1-1.5 1.5h-10A1.5 1.5 0 0 1 6 19.5v-15A1.5 1.5 0 0 1 7.5 3z" opacity=".62"/><path d="M13.7 3 19 8.3h-3.8a1.5 1.5 0 0 1-1.5-1.5z"/><rect x="9" y="12" width="7" height="1.8" rx=".9"/><rect x="9" y="15.6" width="5" height="1.8" rx=".9"/>',
      logo: '<path d="M7 3.5h7l4 4V20.5H7z"/><path d="M14 3.5v4h4"/><path d="M10 12.5h5"/><path d="M10 16h5"/>' },
    { id: 'omni', name: 'Omni', seed: 'oklch(0.79 0.16 78)', note: 'Amber',
      glyph: '<path d="M3 13.2 5.7 6a1.6 1.6 0 0 1 1.5-1h9.6a1.6 1.6 0 0 1 1.5 1L21 13.2z" opacity=".62"/><path d="M3 13.2h5.3l1.3 2.2h4.8l1.3-2.2H21v4.6a1.7 1.7 0 0 1-1.7 1.7H4.7A1.7 1.7 0 0 1 3 17.8z"/>',
      logo: '<path d="M3.5 13.5 6 6.5h12l2.5 7v4a1.5 1.5 0 0 1-1.5 1.5H5a1.5 1.5 0 0 1-1.5-1.5z"/><path d="M3.5 13.5h4.5l1.2 2h5.6l1.2-2h4.5"/><path d="m9.5 10 1.8 1.8L15 8.2"/>' },
    { id: 'cook', name: 'Cook', seed: 'oklch(0.585 0.085 148)', note: 'Salbei',
      glyph: '<path d="M4.5 19.5C4.5 11 9.7 5.4 19.5 4.5 18.6 14.3 13 19.5 4.5 19.5z"/>',
      logo: '<path d="M5 19c0-8 5-13 14-14-1 9-6 14-14 14z"/><path d="M5 19 13 11"/>' },
    { id: 'read', name: 'Read', seed: 'oklch(0.55 0.15 50)', note: 'Rost-Orange',
      glyph: '<path d="M3.5 6.2c3.1-1.4 5.9-1.1 8 .9v12.8c-2.1-1.9-4.9-2.2-8-.9z"/><path d="M20.5 6.2c-3.1-1.4-5.9-1.1-8 .9v12.8c2.1-1.9 4.9-2.2 8-.9z" opacity=".62"/>',
      logo: '<path d="M4 6.5c3-1.3 5.6-1 8 1 2.4-2 5-2.3 8-1V19c-3-1.3-5.6-1-8 1-2.4-2-5-2.3-8-1z"/><path d="M12 7.5V20"/>' },
  ];

  /* Richtungen: Werte stehen ausschließlich in themes/<id>.css */
  const THEMES = [
    { key: 'a', id: 'ruhig', name: 'Ruhig', character: 'Weiße Karten auf kühlem Grau, großer Titel wie in iOS, getönte Icons. Nah an Finanzguru.',
      points: ['Großer Titel, der beim Scrollen in die Leiste wandert', 'Karten mit Radius 14, ohne Schatten', 'Icons auf getönter Fläche, Schrift Inter'] },
    { key: 'b', id: 'warm', name: 'Warm', character: 'Papiertöne, Bricolage in Titeln und Zahlen, weiche Schatten. Am nächsten an Paper „Atelier“.',
      points: ['Bricolage für Titel, Kennzahlen und Abschnitte', 'Karten mit Papier-Schatten, Radius 20, Zeilen ab 56 px', 'Blatt-Vorschauen gestapelt, kräftiger Stempel'] },
    { key: 'c', id: 'praezise', name: 'Präzise', character: 'Weiß, flache Listen mit Haarlinien, Schrift Geist. Dicht wie ein Werkzeug.',
      points: ['Keine Karten: Listen flach mit Haarlinien', 'Kennzahlen in einer Zeile, Zeilen 44 px, Radius 8', 'Glyphen statt Icon-Flächen, sonst nur Schwarz und Grau'] },
  ];

  return { APPS, THEMES };
});
