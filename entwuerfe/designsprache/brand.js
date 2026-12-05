/* Marken je App und Richtungen (Themes). Läuft im Browser (global CsBrand) und in Node (require).
   Eine App liefert nur: Name, Seed-Farbe, Logo. Alles andere kommt aus dem System. */
(function (root, factory) {
  const B = factory();
  if (typeof module === 'object' && module.exports) module.exports = B; else root.CsBrand = B;
})(typeof self !== 'undefined' ? self : this, function () {
  const APPS = [
    { id: 'finance', name: 'Finance', seed: 'oklch(0.47 0.17 262)', note: 'Navy-Blau',
      logo: '<path d="M6 17v-4"/><path d="M12 17V9"/><path d="M18 17V6"/>' },
    { id: 'paper', name: 'Paper', seed: 'oklch(0.56 0.16 18)', note: 'Karmin',
      logo: '<path d="M7 3.5h7l4 4V20.5H7z"/><path d="M14 3.5v4h4"/><path d="M10 12.5h5"/><path d="M10 16h5"/>' },
    { id: 'omni', name: 'Omni', seed: 'oklch(0.79 0.16 78)', note: 'Amber',
      logo: '<path d="M3.5 13.5 6 6.5h12l2.5 7v4a1.5 1.5 0 0 1-1.5 1.5H5a1.5 1.5 0 0 1-1.5-1.5z"/><path d="M3.5 13.5h4.5l1.2 2h5.6l1.2-2h4.5"/><path d="m9.5 10 1.8 1.8L15 8.2"/>' },
    { id: 'cook', name: 'Cook', seed: 'oklch(0.585 0.085 148)', note: 'Salbei',
      logo: '<path d="M5 19c0-8 5-13 14-14-1 9-6 14-14 14z"/><path d="M5 19 13 11"/>' },
    { id: 'read', name: 'Read', seed: 'oklch(0.55 0.15 50)', note: 'Rost-Orange',
      logo: '<path d="M4 6.5c3-1.3 5.6-1 8 1 2.4-2 5-2.3 8-1V19c-3-1.3-5.6-1-8 1-2.4-2-5-2.3-8-1z"/><path d="M12 7.5V20"/>' },
  ];

  /* Richtungen: Werte stehen ausschliesslich in themes/<id>.css */
  const THEMES = [
    { key: 'a', id: 'ruhig', name: 'Ruhig', recommended: true,
      points: ['Inter, ruhige Zeilen wie Finanzguru, Titel 22/700', 'Kennzahlen ohne Karte, gefüllte Icon-Chips, Sektionsköpfe 14/500', 'Weisse Gruppen auf kühlem Grau, Radius 14, ohne Schatten'] },
    { key: 'b', id: 'warm', name: 'Warm',
      points: ['Papier-Neutrals, Bricolage nur für Seitentitel und Hero-Betrag', 'Runde Knöpfe, Chips und Icon-Chips, mehr Luft', 'Seitenrand 20, Zeilen 64, Radius 16'] },
    { key: 'c', id: 'praezise', name: 'Präzise',
      points: ['Gruppierte Einschub-Listen wie iOS-Einstellungen', 'Grosser Titel mit Logo, klappt beim Scrollen in die Leiste', 'Geist, dichter, Zeilen 48, Radius 12'] },
  ];

  return { APPS, THEMES };
});
