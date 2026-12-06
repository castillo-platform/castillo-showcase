/* Marken je App und Richtungen (Themes). glyph = gefülltes Logo für App-Icon und Kopf, logo = Kontur (Reserve). Läuft im Browser (global CsBrand) und in Node (require).
   Eine App liefert nur: Name, Seed-Farbe, Logo. Alles andere kommt aus dem System. */
(function (root, factory) {
  const B = factory();
  if (typeof module === 'object' && module.exports) module.exports = B; else root.CsBrand = B;
})(typeof self !== 'undefined' ? self : this, function () {
  const APPS = [
    /* Runde 9 Phase C (Googles „Energy“): Kernfarbe plus von Hand gewählter heller Partner mit Hue-Shift statt rechnerischer
       Tonstufen. hand: text = Text-Ton auf Weiss, container = getönte Fläche, partner = Verlauf nach der Kernfarbe (ab ~55 %),
       branch = Nebenzweig, third = dritte Farbe in Überlagerungen (Icon-Inneres), on = Schrift auf der Kernfarbe. */
    { id: 'finance', name: 'Finance', seed: '#1f6feb', note: 'Blau',
      /* EI 14: Verlauf Blau → Periwinkel → Cyan wie auf der Vergleichsseite; dritte Farbe ist das Cyan (deutlich eigene Stufe) */
      hand: { text: '#1557c9', container: '#e3edfd', partner: ['#9aa6ff', '#6fd3ff'], third: '#6fd3ff' },
      glyph: '<rect x="4.25" y="12" width="3.9" height="7.5" rx="1.3"/><rect x="10.05" y="8" width="3.9" height="11.5" rx="1.3"/><rect x="15.85" y="4.5" width="3.9" height="15" rx="1.3"/>',
      logo: '<path d="M6 17v-4"/><path d="M12 17V9"/><path d="M18 17V6"/>' },
    { id: 'paper', name: 'Paper', seed: '#d9381e', note: 'Zinnober',
      /* EI 2, VN 18: Partner sättiger und wärmer (Korall → kräftiges Pink #FC619E wie Googles Rot), ΔE ≥ 8 zum Omni-Ende */
      hand: { text: '#b42a12', container: '#fbe7e2', partner: ['#ff8a7a', '#fc619e'], third: '#ffb3c7' },
      glyph: '<path d="M7.5 3h6.2L19 8.3v11.2a1.5 1.5 0 0 1-1.5 1.5h-10A1.5 1.5 0 0 1 6 19.5v-15A1.5 1.5 0 0 1 7.5 3z" opacity=".62"/><path d="M13.7 3 19 8.3h-3.8a1.5 1.5 0 0 1-1.5-1.5z"/><rect x="9" y="12" width="7" height="1.8" rx=".9"/><rect x="9" y="15.6" width="5" height="1.8" rx=".9"/>',
      logo: '<path d="M7 3.5h7l4 4V20.5H7z"/><path d="M14 3.5v4h4"/><path d="M10 12.5h5"/><path d="M10 16h5"/>' },
    { id: 'omni', name: 'Omni', seed: '#e9a114', note: 'Amber',
      /* EI 2, VN 18: Partner Pfirsich/Hellamber (Hue-Shift höchstens ±20°, kein Rosa: das liest sich als Paper).
         EI 15: Text-Ton #986100 überall (nicht #9a6200 wie die heutige App): #9a6200 hält auf der grauen Knopffläche nur
         4.3:1, #986100 ist der nächste Ton mit 4.5 (WCAG AA). */
      hand: { text: '#986100', container: '#fcf1dc', partner: ['#ffc46b', '#ffb98a'], third: '#ffd38a', on: '#1e1915' },
      glyph: '<path d="M20.15 10.42A8.3 8.3 0 1 1 13.58 3.85A1.40 1.40 0 0 1 13.05 6.6A5.5 5.5 0 1 0 17.4 10.95A1.40 1.40 0 0 1 20.15 10.42z"/><circle cx="17.2" cy="6.8" r="2.1"/>',
      logo: '<path d="M18.7 10.8A6.9 6.9 0 1 1 13.2 5.3"/><circle cx="17.2" cy="6.8" r="1.2"/>' },
    { id: 'cook', name: 'Cook', seed: 'oklch(0.585 0.085 148)', note: 'Salbei',
      glyph: '<path d="M4.5 19.5C4.5 11 9.7 5.4 19.5 4.5 18.6 14.3 13 19.5 4.5 19.5z"/>',
      logo: '<path d="M5 19c0-8 5-13 14-14-1 9-6 14-14 14z"/><path d="M5 19 13 11"/>' },
    { id: 'read', name: 'Read', seed: 'oklch(0.55 0.15 50)', note: 'Rost-Orange',
      glyph: '<path d="M3.5 6.2c3.1-1.4 5.9-1.1 8 .9v12.8c-2.1-1.9-4.9-2.2-8-.9z"/><path d="M20.5 6.2c-3.1-1.4-5.9-1.1-8 .9v12.8c2.1-1.9 4.9-2.2 8-.9z" opacity=".62"/>',
      logo: '<path d="M4 6.5c3-1.3 5.6-1 8 1 2.4-2 5-2.3 8-1V19c-3-1.3-5.6-1-8 1-2.4-2-5-2.3-8-1z"/><path d="M12 7.5V20"/>' },
  ];

  /* Richtungen: Werte stehen ausschließlich in themes/<id>.css */
  const THEMES = [
    { key: 'a', id: 'ruhig', name: 'Ruhig', character: 'Weiße Gruppen auf kühlem Grau, großer Titel wie in iOS, Systemschrift. Nah an Finanzguru.',
      points: ['Großer Titel, der beim Scrollen in die Leiste wandert', 'Gruppen mit Radius 10, Knöpfe 6, ohne Schatten', 'Systemschrift (SF Pro auf dem iPhone), Typo 34 / 22 / 17 / 16 / 14'] },
    { key: 'b', id: 'warm', name: 'Warm', character: 'Fast neutraler Grund, Bricolage nur im Seitentitel, Zinnober als Akzent. Am nächsten an Paper „Atelier“.',
      points: ['Bricolage nur im Seitentitel, sonst Systemschrift', 'Gruppen mit Radius 10 ohne Schatten, Zeilen ab 60 px', 'Blatt-Vorschauen gestapelt, kräftiger Stempel'] },
    { key: 'c', id: 'praezise', name: 'Präzise', character: 'Weiß, flache Listen mit Haarlinien, Systemschrift. Dicht wie ein Werkzeug.',
      points: ['Keine Karten: Listen flach mit Haarlinien', 'Kennzahlen in einer Zeile, Zeilen 44 px, Radius 6', 'Glyphen statt Icon-Flächen, sonst nur Schwarz und Grau'] },
    /* Runde 9: drei weitere Richtungen nach nativen Vorbildern (set 2). Eigene Regeln je Richtung im Kit. */
    { key: 'd', id: 'glas', name: 'Glas', set: 2, model: 'Apple iOS 26 (Liquid Glass), wie das Original',
      character: 'Wie iOS 26 im Original: App-Logo neben dem großen Titel, unten die schwebende Glas-Kapsel mit der runden Suche daneben (unter 400 px Breite steht die Suche oben im Kopf), Inhalt scrollt unscharf darunter. Schriftgrößen und Rundungen nach Apple HIG.',
      points: ['Glas nur in der Navigation: Tab-Kapsel 62, runde Suche daneben (die einzige Suche), Kopfband beim Scrollen, Sheet', 'Typo nach Apple HIG: 34 / 22 / 17 / 15 / 13, Tab-Beschriftung 10, Systemschrift', 'Gruppen deckend weiß mit Radius 26, Knöpfe und Chips als Kapsel, kein Farbschein im Grund'],
      rules: ['Glas nur in der Navigationsebene: Tab-Kapsel, Glas-Suche, Kopfknöpfe, Kopfband beim Scrollen, Sheet. Listen, Kennzahlen und Vorschläge bleiben deckend',
        'Höchstens drei Blur-Flächen gleichzeitig (offenes Sheet: Leisten ohne Blur), nie Glas auf Glas, Blur-Radius nie animiert, kein url() in backdrop-filter',
        'Glas: 64 % Weiß, Blur 16, Lichtkante als Verlaufsrand (hell oben links, Rückreflex unten rechts), schlanker Schatten',
        'Text auf Glas deckend (#000, #1d1d1f, #3c3c43), Kontrast ≥4.5 im schlimmsten Fall über App-, Daten-, Tintenfarbe und Schwarz',
        'Schalter Glas klar / Standard / deckend im Mehr-Menü (?glas=), deckend ohne backdrop-filter und bei Mehr Kontrast',
        'Tab-Kapsel 62 px, Glas-Suche 62 px rund, 8 px daneben; keine zweite Suche im Kopf (unter 400 px Breite nur die Suche im Kopf). Druck lässt Glas wachsen',
        'Wie das Original (Owner-Entscheid Runde 9): Typo-Skala und Radien nach Apple HIG statt der Regeln für A, B, C und F'],
      sources: [['Apple WWDC25 „Meet Liquid Glass“', 'https://developer.apple.com/videos/play/wwdc2025/219/'], ['Apple HIG Materials', 'https://developer.apple.com/design/human-interface-guidelines/materials'], ['Apple HIG Tab bars (Suche als eigener Knopf)', 'https://developer.apple.com/design/human-interface-guidelines/tab-bars'], ['WebKit-Bug 245510 (backdrop-filter url)', 'https://bugs.webkit.org/show_bug.cgi?id=245510'], ['NN/g zu Liquid Glass', 'https://nngroup.com/articles/liquid-glass']] },
    { key: 'e', id: 'schwebend', name: 'Energy', set: 2, model: 'Google Material 3 Expressive und Energy (2026), wie das Original',
      character: 'Wie Googles Apps 2026 im Original: Google Sans Flex, Werkzeugleiste mit großem Aktionsknopf, Kennzahlen als tonale Kacheln, Knöpfe als Pille, Federn beim Drücken. Flächen neutral grau.',
      points: ['Werkzeugleiste 64 mit Aktionsknopf 56 (r16), die Suche oben im Kopf', 'Typo und Radien nach Material 3: Titel 34, Gruppen r24, Logo 40, Avatar rund', 'KI arbeitet: Lichtkante in Googles vier Partnerfarben und ein morphendes Ladezeichen'],
      rules: ['Energy-Prinzip: eine Kernfarbe je App (bis etwa 55 % des Verlaufs), dann Partnerfarbe, eine dritte Farbe nur als Überlagerung; Verläufe in oklch',
        'Flächen neutral (Seite #F3F4F7, tonale Fläche #EDF0F6), Ebenen durch Ton statt Linie; Schatten nur Werkzeugleiste, FAB (e3) und Sheet (e1)',
        'Werkzeugleiste 64 px Kapsel, 16 px vom Rand; FAB 56 px, r16, gedrückt r12, daneben mit 8 px Abstand; kräftig: FAB im Energy-Verlauf, zurückhaltend: tonal',
        'Formen aus dem M3-Set sparsam: Avatar rund, Ladezeichen morpht durch sieben Formen (clip-path shape() mit polygon()-Rückfall)',
        'Federn per linear() mit cubic-bezier-Rückfall; Push und Tabwechsel ohne Überschwingen; prefers-reduced-motion hält Lichtkante und Ladezeichen an',
        'Google Sans Flex mit den Achsen wght, wdth, opsz und ROND: Titel 500 mit runden Enden, Zahlen wdth 94, Tab-Beschriftung wdth 90',
        'KI-Kennzeichnung immer als Text („Vorschlag“), die Lichtkante nur solange die KI arbeitet, nie dauerhaft'],
      sources: [['Google Design: The visual identity of Google in the AI era', 'https://design.google/library/google-ai-era-visual-identity'], ['Material 3 Expressive', 'https://m3.material.io/blog/building-with-m3-expressive'], ['M3 Toolbars', 'https://m3.material.io/components/toolbars/specs'], ['M3 FAB', 'https://m3.material.io/components/floating-action-button/specs'], ['M3 Shapes', 'https://m3.material.io/styles/shape/overview-principles'], ['M3 Loading indicator', 'https://m3.material.io/components/loading-indicator/overview'], ['Google Sans Flex', 'https://github.com/googlefonts/googlesans-flex']] },
    /* Runde 9, Owner: „eine Mischung mit den besten Sachen aus A, C, D und E“. set 3 = eigene breite Karte (keine Empfehlung; die Wahl ist offen). */
    { key: 'f', id: 'kombi', name: 'Kombi', set: 3, model: 'Teile aus A, C, D und E',
      character: 'Kopf und Flächen wie A, Dichte wie C, Navigation aus Glas wie D, Farbe nach Googles Prinzip wie E. Eine Suche, oben im Kopf.',
      points: ['App-Logo und großer Titel, weiße Gruppen mit Radius 10 auf kühlem Grau (A)', 'Zeilen 48 bis 72 statt 60 bis 80 (C), gefüllte Icon-Chips (A)', 'Schwebende Glas-Kapsel über die ganze Breite, Glas-Sheet (D)', 'Aktiver Tab im hellen App-Ton, KI-Lichtkante in der App-Farbe nur während die KI arbeitet (E)'],
      origin: [['A Ruhig', 'App-Logo und großer Titel 34, Systemschrift, kühles Grau mit weißen Gruppen r10, Knöpfe r6, Zurück mit Text, gefüllte Icon-Chips vor Zeilen'],
        ['C Präzise', 'Zeilen 48 / 56 / 64 / 72, Zahlen tabellarisch, Kennzahlen ohne Fläche in einer Zeile'],
        ['D Glas', 'Schwebende Glas-Kapsel, Linse als aktiver Tab, Kopfband aus Glas beim Scrollen, Glas-Sheet, Abschnittsköpfe fett über der Gruppe'],
        ['E Energy', 'Kernfarbe mit hellem Partner je App: als Ton der Linse und als 1,5-px-Lichtkante, solange die KI arbeitet; Seitengrund bleibt neutral']],
      left: 'Weggelassen: Kopf ohne Logo, runde Glas-Knöpfe und Farbschein oben (D), zweite Suche unten (D, E), Radius 26 und Kapsel-Knöpfe im Inhalt (D), Google-Schrift, Cookie-Formen, FAB und Pillen (E), Listen ohne Gruppen (C), Betragsspalte, Mono-Zahlen und Pfad-Kopf (alte F).',
      rules: ['Grundhaltung: A als Ruhe, C als Maß, D als Navigation, E als Licht. Rund und gläsern ist nur, was schwebt; der Inhalt darunter bleibt ruhig (r10, keine Pillen, keine Schatten)',
        'Kopf: App-Logo 36 und großer Titel 34/700, Kopfknöpfe flach 44, Zurück mit Text und Chevron in App-Farbe; beim Scrollen Kopfband aus Glas mit Titel 17/600',
        'Eine Suche: Lupe im Kopf oder Suchfeld r6 in Listen, kein Knopf neben der Kapsel',
        'Tab-Kapsel 62 aus Glas, 20 vom Rand wie der Inhalt, aktiver Tab als Linse im hellen App-Ton (Container), Symbol in App-Farbe, Beschriftung in Tinte',
        'Gruppen weiß r10 auf #f4f5f7 ohne Schatten, Haarlinie ab Textkante; Zeilen 48 / 56 / 64 / 72, Seitenrand 20, Abschnittskopf 16/600 in Textfarbe',
        'Gefüllte Icon-Chips wie A (Kategorie- oder App-Farbe, Glyphe hell darauf), Konten- und Händler-Kennungen als abgerundetes Quadrat, Zahlen tabellarisch ohne eigene Spalte',
        'Glas wie D, eine Stufe dichter (Tönung 72 %, Blur 14): höchstens drei Blur-Flächen, Text auf Glas deckend (≥4.5 im schlimmsten Fall), kein url() im Filter, Schalter klar / Standard / deckend',
        'Licht wie E, leiser: KI-Lichtkante 1,5 px in Kern- und Partnerfarbe der App nur während die KI arbeitet, keine Glut, kein Formen-Ladezeichen; Text „Vorschläge werden erstellt …“ steht immer dabei. Kein Farbschein im Seitengrund (getönt nur in kräftig)'],
      sources: [['Apple HIG Materials', 'https://developer.apple.com/design/human-interface-guidelines/materials'], ['Apple WWDC25 „Get to know the new design system“', 'https://developer.apple.com/videos/play/wwdc2025/356/'], ['Google Design: The visual identity of Google in the AI era', 'https://design.google/library/google-ai-era-visual-identity']] },
  ];

  return { APPS, THEMES };
});
