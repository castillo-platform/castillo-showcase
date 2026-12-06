/* cs · App Finance: Tabs, Seiten, Detailseiten, Vorschläge, Kontextmenü und Aktionen.
   Wird vor app.js geladen und meldet sich bei der Shell an. Diese Datei ist allein bearbeitbar: alles Gemeinsame
   (Zeile, Gruppe, Knöpfe, Navigation, Toast, Sheets) kommt über cs aus app.js (Liste dort, Abschnitt „App-Schnittstelle“).
   Eigene Gestaltung in apps/finance.css (Ebene cs.app.finance), Selektoren unter [data-cs-app="finance"].
   Runde 9: Sichten, Reihenfolge, Wörter und Demo-Daten wie die echte App (Demo-Haushalt, platform-upstream/finance
   internal/demo). Leiste fest: Übersicht, Monat, Vermögen, Ausgaben, Mehr – auf jeder Seite.
   Buchungen und Planung sind Push-Seiten (Routen buchungen:alle, planung:ziele) aus „Alle Buchungen“, der Suche und Mehr.
   Die alten Tabs list und goals bleiben für die alten URLs (#finance/list, #finance/goals); finance.css blendet sie
   in der Leiste aus und markiert dann „Mehr“ wie die echte App. */
(self.CsAppDefs ||= {}).finance = (cs) => {
  const { D, S, I, NB, NNB, EUR, MON, MONL, n2, n0, esc, sum, short, dayLabel, row, group, section, sideText, chips, search, noHits, btn, status, empty, mark, sr, filt, go, back, toast, refreshTop, refreshPage, updateTabbar, removeRow, removeFromDetail, setBusy, listSheet, appEl } = cs;
  const P = () => cs.app('paper');

  /* ---------- Demo-Daten wie die echte App (Demo-Haushalt, Stand 5.12.2026) ----------
     Konten, Gruppen, Reihenfolge und Beträge wie die Vorher-Aufnahme; Beträge ganzzahlig wie die App.
     Abweichung: USD-Konto Direktbank 271 statt 272, damit die ganzzahligen Zeilen genau die Gruppensumme 10’817 ergeben
     (die App rundet jede Zeile für sich). Sparen wie der Demo-Haushalt: Tagesgeld 2’850, Festgeld 3’075, P2P 3’133.
     Gruppen ab Wertpapiere ergänzt (die Aufnahme zeigt nur Alltag und Sparen), so dass sie die Werte der Sicht
     Vermögen ergeben: vor Krediten 285’217, Restschuld 108’103 (3 Darlehen), Steuerschuld 6’577, netto 170’537.
     Nachrechnen: artifacts/design-research/round9c-work/finance-sums.mjs. */
  const BANKS = {
    broker: { name: 'Nordkap Broker', bg: '#1d2b3a', g: '<rect x="6" y="13" width="3" height="5" rx=".6" fill="#fff"/><rect x="10.5" y="10" width="3" height="8" rx=".6" fill="#fff"/><rect x="15" y="6.5" width="3" height="11.5" rx=".6" fill="#7fd1ae"/>' },
    beispiel: { name: 'Beispielbank', bg: '#0b5c4a', g: '<circle cx="12" cy="12" r="6" stroke="#fff" stroke-width="2.2" fill="none"/><circle cx="12" cy="12" r="2" fill="#fff"/>' },
    direkt: { name: 'Direktbank', bg: '#b3261e', g: '<path d="m9 6.5 6 5.5-6 5.5" stroke="#fff" stroke-width="2.6" fill="none" stroke-linecap="round" stroke-linejoin="round"/>' },
    berg: { name: 'Bergbank', bg: '#2f6db3', g: '<path d="M4.5 17.5 10 9l3 4.5 2-3 4.5 7z" fill="#fff"/>' },
    karte: { name: 'Kartenbank', bg: '#26282c', g: '<rect x="5" y="7.5" width="14" height="9" rx="1.6" stroke="#fff" stroke-width="1.6" fill="none"/><path d="M5 10.5h14" stroke="#fff" stroke-width="1.8"/>' },
    muster: { name: 'Musterbank', bg: '#5b3f8c', g: '<path d="M6 17V8l6 5 6-5v9" stroke="#fff" stroke-width="2.2" fill="none" stroke-linejoin="round"/>' },
    foerder: { name: 'Beispiel-Förderbank', bg: '#a5631b', g: '<path d="M12 5.5v13M7 10.5l5-5 5 5" stroke="#fff" stroke-width="2.4" fill="none" stroke-linecap="round" stroke-linejoin="round"/>' },
    alpen: { name: 'Alpenbank', bg: '#3c5a4d', g: '<path d="M4.5 17.5 9.5 9l2.5 4 1.8-2.6 5.7 7.1z" fill="#fff"/><circle cx="16.5" cy="7.5" r="1.6" fill="#fff"/>' },
  };
  const GROUPS = [
    { id: 'alltag', name: 'Alltagskonten' }, { id: 'sparen', name: 'Sparen' }, { id: 'wertpapiere', name: 'Wertpapiere' },
    { id: 'sachwerte', name: 'Sachwerte' }, { id: 'sonstiges', name: 'Sonstiges' }, { id: 'kredite', name: 'Kredite und Schulden' },
  ];
  /* kind wie die App: checking, savings und card zählen zu „Sofort verfügbar“ (Konten + Tagesgeld) */
  const ACC = [
    { id: 'broker-eur', g: 'alltag', kind: 'broker', name: 'Verrechnungskonto Broker', bank: 'broker', balance: 5471 },
    { id: 'giro', g: 'alltag', kind: 'checking', name: 'Beispielbank', bank: 'beispiel', balance: 3140, fresh: true },
    { id: 'direkt-eur', g: 'alltag', kind: 'broker', name: 'Verrechnungskonto Direktbank', bank: 'direkt', balance: 1700 },
    { id: 'broker-usd', g: 'alltag', kind: 'broker', name: 'USD-Konto Broker', bank: 'broker', balance: -931 },
    { id: 'gemeinsam', g: 'alltag', kind: 'checking', name: 'Gemeinschaftskonto', bank: 'beispiel', balance: 640, sub: 'Stand 30.11.2026', fresh: true },
    { id: 'direkt-chf', g: 'alltag', kind: 'broker', name: 'CHF-Konto Direktbank', bank: 'direkt', balance: 338, chf: 320 },
    { id: 'berg', g: 'alltag', kind: 'broker', name: 'Privatkonto Bergbank', bank: 'berg', balance: 313 },
    { id: 'direkt-usd', g: 'alltag', kind: 'broker', name: 'USD-Konto Direktbank', bank: 'direkt', balance: 271 },
    { id: 'karte', g: 'alltag', kind: 'card', name: 'Kartenbank', bank: 'karte', balance: -125, chf: -118.4, sub: 'Stand 30.11.2026', fresh: true },
    { id: 'tages', g: 'sparen', kind: 'savings', name: 'Tagesgeld', bank: 'direkt', balance: 2850, sub: '2.1 % Zins' },
    { id: 'festgeld', g: 'sparen', kind: 'fixed', name: 'Festgeld Musterbank', bank: 'muster', balance: 3075, sub: 'fällig 14.1.2027' },
    { id: 'p2p', g: 'sparen', kind: 'p2p', name: 'Muster P2P Plattform', icon: 'users', balance: 3133 },
    { id: 'depot', g: 'wertpapiere', kind: 'investment', name: 'Depot Broker', bank: 'broker', balance: 31418, sub: '+3.4 % seit Jan.' },
    { id: 'depot2', g: 'wertpapiere', kind: 'investment', name: 'Depot Direktbank', bank: 'direkt', balance: 13444 },
    { id: 'wohnung', g: 'sachwerte', kind: 'other', name: 'Eigentumswohnung', icon: 'house', balance: 212000, sub: 'Schätzwert 2026' },
    { id: 'auto', g: 'sachwerte', kind: 'other', name: 'Auto', icon: 'fuel', balance: 2180, sub: 'Restwert' },
    { id: 'bauspar', g: 'sonstiges', kind: 'other', name: 'Bausparvertrag Bergbank', bank: 'berg', balance: 6300 },
    { id: 'darlehen1', g: 'kredite', kind: 'loan', name: 'Musterbank Wohnung', bank: 'muster', balance: -71500, sub: '1.45 % bis 2031', loan: true },
    { id: 'darlehen2', g: 'kredite', kind: 'loan', name: 'Förderkredit', bank: 'foerder', balance: -23220, sub: '0.95 % bis Okt. 2027', loan: true },
    { id: 'darlehen3', g: 'kredite', kind: 'loan', name: 'Alpenbank Wohnung', bank: 'alpen', balance: -13383, sub: '1.25 % bis 2030', loan: true },
    { id: 'steuer', g: 'kredite', kind: 'tax', name: 'Steuerschuld', art: 'finanzamt', balance: -6577, sub: 'Nachzahlung 2025, fällig 15.2.2027' },
  ];
  /* Kategorien wie die App (Finanzguru-Hauptkategorien); data = Datenfarbe für das Kit */
  const CATS = {
    essen: { name: 'Lebensmittel', icon: 'cart', data: 2 },
    wohnen: { name: 'Wohnen', icon: 'house', data: 1 },
    energie: { name: 'Energie', icon: 'zap', data: 7 },
    kinder: { name: 'Kinder', icon: 'users', data: 4 },
    vers: { name: 'Versicherungen', icon: 'shield', data: 5 },
    mobil: { name: 'Mobilität', icon: 'fuel', data: 3 },
    freizeit: { name: 'Freizeit', icon: 'ticket', data: 4 },
    abo: { name: 'Abos', icon: 'repeat', data: 6 },
    lohn: { name: 'Einnahmen', icon: 'briefcase', data: 8 },
    kredit: { name: 'Kredite', icon: 'landmark', data: 0 },
    sparen: { name: 'Sparen', icon: 'piggy', data: 0 },
    offen: { name: 'Ohne Kategorie', icon: 'tag', data: 0 },
  };
  /* Buchungen Dezember und November wie der Demo-Haushalt (Datei der Beispielbank, Finanzguru-Export =
     Gemeinschaftskonto, Kartenbank in CHF, zum Kurs 1.056 in Euro). Dezember: 7 Buchungen, Ein +2’190,
     Aus −530. 32 ungelesen (Dezember und November ab dem 4.). id 1 = Drogerie Sonne (Buchungsdetail wie vorher).
     Ohne Kategorie und mit Vorschlag: Deutsche Bahn, Coop Pronto, SBB Mobile Ticket. */
  const GF = 'Umsaetze_Gemeinschaftskonto_2026.12.05.csv', IF = 'Beispielbank_20261205.csv', CF = 'Kartenbank.csv';
  const BOOKINGS = [
    { id: 2, day: '2026-12-05', who: 'REWE Markt', cat: 'essen', amount: -92.4, acc: 'giro', isNew: true, purpose: 'REWE Markt - (Lastschrift Einkauf)', file: IF },
    { id: 1, day: '2026-12-04', who: 'Drogerie Sonne', cat: 'essen', amount: -23.85, acc: 'gemeinsam', isNew: true, purpose: 'Einkauf Filiale 4 12/2026', fg: 'Drogerie', file: GF, sources: 2, receipt: true },
    { id: 3, day: '2026-12-03', who: 'Beispiel Bu Versicherung', cat: 'vers', amount: -28.6, acc: 'giro', isNew: true, purpose: 'Beispiel BU Versicherung - (Lastschrift Berufsunfaehigkeitsversicherung)', file: IF },
    { id: 5, day: '2026-12-03', who: 'Muster Risikoleben', cat: 'vers', amount: -9.9, acc: 'giro', isNew: true, purpose: 'Muster Leben AG - (Lastschrift Risikolebensversicherung)', file: IF },
    { id: 7, day: '2026-12-02', who: 'Hausgeld Wohnung', cat: 'wohnen', amount: -310, acc: 'gemeinsam', isNew: true, purpose: 'Hausgeld Wohnung 3 12/2026', fg: 'Nebenkosten', file: GF, sources: 2 },
    { id: 8, day: '2026-12-02', who: 'Hausverwaltung Muster', cat: 'wohnen', amount: -65, acc: 'giro', isNew: true, purpose: 'Hausverwaltung Muster - (Dauerauftrag Stellplatz)', file: IF },
    { id: 9, day: '2026-12-01', who: 'Example Employer', cat: 'lohn', amount: 2190, acc: 'giro', isNew: true, purpose: 'Example Employer GmbH - (Gehalt Lohn 12/2026)', file: IF },
    { id: 10, day: '2026-11-28', who: 'Musterbank', cat: 'kredit', amount: -210, acc: 'giro', isNew: true, purpose: 'Musterbank - (Lastschrift Darlehen Rate)', file: IF },
    { id: 11, day: '2026-11-28', who: 'Beispiel-Förderbank', cat: 'kredit', amount: -105, acc: 'giro', isNew: true, purpose: 'Beispiel-Förderbank - (Lastschrift Rate)', file: IF },
    { id: 13, day: '2026-11-27', who: 'Hausrat Beispiel', cat: 'vers', amount: -14.5, acc: 'gemeinsam', isNew: true, purpose: 'Hausrat Beitrag 11/2026', fg: 'Sonstiges', file: GF, sources: 2 },
    { id: 14, day: '2026-11-26', who: 'Tagesgeld', cat: 'sparen', amount: -75, acc: 'giro', isNew: true, purpose: 'Sparplan - (Dauerauftrag Tagesgeld)', file: IF },
    { id: 4, day: '2026-11-24', who: 'Deutsche Bahn', cat: 'offen', guess: 'mobil', why: 'Fahrkarte. Die Bahn-Tickets der Monate davor stehen unter Mobilität.', amount: -49, acc: 'giro', isNew: true, purpose: 'Deutsche Bahn - (Kartenzahlung Ticket)', file: IF },
    { id: 15, day: '2026-11-22', who: 'Streamingdienst Eins', cat: 'abo', amount: -12.99, acc: 'gemeinsam', isNew: true, purpose: 'Abo Monat 11/2026', fg: 'Serien & Filme', file: GF, sources: 2 },
    { id: 12, day: '2026-11-21', who: 'SBB Mobile Ticket', cat: 'offen', guess: 'mobil', why: 'Wie die SBB-Buchungen davor: Mobilität.', amount: -19.01, acc: 'karte', isNew: true, purpose: 'SBB Mobile Ticket · CHF 18.00', file: CF },
    { id: 16, day: '2026-11-20', who: 'Mobilfunk AG', cat: 'abo', amount: -34.99, acc: 'giro', isNew: true, purpose: 'Mobilfunk AG - (Lastschrift Vertrag)', file: IF },
    { id: 17, day: '2026-11-19', who: 'Schulverein Lindenschule', cat: 'kinder', amount: -92, acc: 'gemeinsam', isNew: true, purpose: 'Mittagessen 11/2026', fg: 'Schule', file: GF, sources: 2 },
    { id: 18, day: '2026-11-18', who: 'Familienkasse Musterstadt', cat: 'lohn', amount: 1036, acc: 'gemeinsam', isNew: true, purpose: 'Kindergeld KG-Nr 000FK000000 11/2026', fg: 'Kindergeld', file: GF, sources: 2 },
    { id: 19, day: '2026-11-18', who: 'Pizzeria Roma', cat: 'freizeit', amount: -50.9, acc: 'giro', isNew: true, purpose: 'Pizzeria Roma - (Kartenzahlung Essen)', file: IF },
    { id: 20, day: '2026-11-16', who: 'Fitnessstudio', cat: 'freizeit', amount: -39.9, acc: 'giro', isNew: true, purpose: 'Fitnessstudio - (Lastschrift Beitrag)', file: IF },
    { id: 21, day: '2026-11-16', who: 'Buchladen Seite 7', cat: 'freizeit', amount: -18.9, acc: 'gemeinsam', isNew: true, purpose: 'Kartenzahlung 11/2026', fg: 'Sonstige Freizeitausgaben', file: GF, sources: 2 },
    { id: 22, day: '2026-11-15', who: 'Stadtwerke Beispiel', cat: 'energie', amount: -78, acc: 'giro', isNew: true, purpose: 'Stadtwerke Beispiel - (Lastschrift Strom)', file: IF },
    { id: 23, day: '2026-11-15', who: 'Stadt Musterhausen Grundsteuer', cat: 'wohnen', amount: -60, acc: 'giro', isNew: true, purpose: 'Stadt Musterhausen - (Lastschrift Grundsteuer)', file: IF },
    { id: 6, day: '2026-11-14', who: 'Coop Pronto', cat: 'offen', guess: 'essen', unsure: true, why: 'Coop steht bei dir unter Lebensmittel. Pronto ist ein Tankstellenshop, also passt auch Mobilität.', amount: -27.35, acc: 'karte', isNew: true, purpose: 'Coop Pronto · CHF 25.90', file: CF },
    { id: 24, day: '2026-11-13', who: 'Tankstelle Nord', cat: 'mobil', amount: -77.2, acc: 'gemeinsam', isNew: true, purpose: 'Tanken Kartenzahlung 11/2026', fg: 'Tanken', file: GF, sources: 2 },
    { id: 25, day: '2026-11-12', who: 'EDEKA', cat: 'essen', amount: -76.55, acc: 'giro', isNew: true, purpose: 'EDEKA - (Lastschrift Einkauf)', file: IF },
    { id: 26, day: '2026-11-11', who: 'Musikschule Taktvoll', cat: 'kinder', amount: -64, acc: 'gemeinsam', isNew: true, purpose: 'Unterricht 11/2026', fg: 'Hobbys Kinder', file: GF, sources: 2 },
    { id: 27, day: '2026-11-09', who: 'Kita Regenbogen', cat: 'kinder', amount: -180, acc: 'gemeinsam', isNew: true, purpose: 'Beitrag Betreuung 2 Kinder 11/2026', fg: 'Kinderbetreuung', file: GF, sources: 2 },
    { id: 28, day: '2026-11-09', who: 'Streamingdienst', cat: 'abo', amount: -13.99, acc: 'giro', isNew: true, purpose: 'Streamingdienst - (Lastschrift Abo)', file: IF },
    { id: 29, day: '2026-11-07', who: 'Migros Seewil', cat: 'essen', amount: -101.69, acc: 'karte', isNew: true, purpose: 'Migros Seewil · CHF 96.30', file: CF },
    { id: 30, day: '2026-11-06', who: 'Stromanbieter Muster', cat: 'energie', amount: -86, acc: 'gemeinsam', isNew: true, purpose: 'Abschlag Strom 11/2026', fg: 'Strom', file: GF, sources: 2 },
    { id: 31, day: '2026-11-05', who: 'REWE Markt', cat: 'essen', amount: -104.8, acc: 'giro', isNew: true, purpose: 'REWE Markt - (Lastschrift Einkauf)', file: IF },
    { id: 32, day: '2026-11-04', who: 'Drogerie Sonne', cat: 'essen', amount: -23.85, acc: 'gemeinsam', isNew: true, purpose: 'Einkauf Filiale 4 11/2026', fg: 'Drogerie', file: GF, sources: 2 },
    { id: 33, day: '2026-11-03', who: 'Beispiel Bu Versicherung', cat: 'vers', amount: -28.6, acc: 'giro', purpose: 'Beispiel BU Versicherung - (Lastschrift Berufsunfaehigkeitsversicherung)', file: IF },
    { id: 34, day: '2026-11-03', who: 'Muster Risikoleben', cat: 'vers', amount: -9.9, acc: 'giro', purpose: 'Muster Leben AG - (Lastschrift Risikolebensversicherung)', file: IF },
    { id: 35, day: '2026-11-02', who: 'Hausgeld Wohnung', cat: 'wohnen', amount: -310, acc: 'gemeinsam', purpose: 'Hausgeld Wohnung 3 11/2026', fg: 'Nebenkosten', file: GF, sources: 2 },
    { id: 36, day: '2026-11-02', who: 'Hausverwaltung Muster', cat: 'wohnen', amount: -65, acc: 'giro', purpose: 'Hausverwaltung Muster - (Dauerauftrag Stellplatz)', file: IF },
    { id: 37, day: '2026-11-01', who: 'Example Employer', cat: 'lohn', amount: 4650, acc: 'giro', purpose: 'Example Employer GmbH - (Gehalt Lohn 11/2026)', file: IF },
  ];
  D.finance.cats = CATS;
  D.finance.bookings = BOOKINGS;
  const PENDING = [
    { who: 'Baeckerei Mustermann', amount: -4.8, day: '2026-12-05', acc: 'giro', purpose: 'VISA BAECKEREI MUSTERMANN - (Kartenzahlung)' },
    { who: 'Erika Beispiel', amount: -250, day: '2026-12-04', acc: 'giro', purpose: 'Erika Beispiel - (Überweisung) - Anteil Ferienwohnung' },
  ];
  /* Nettovermögen Monatsende Dez. 2025 bis heute (13 Punkte, +24’489 in 12 Monaten) */
  const NET12 = [146048, 147310, 149020, 150880, 150240, 153900, 155210, 157480, 159930, 162050, 164700, 167820, 170537];
  /* Einnahmen und Ausgaben Dez. 2025 bis Nov. 2026 wie die App: Summen Einnahmen 40’136, Konsum 21’723, Steuern 4’800
     (Vorauszahlung im Dez., März, Juni, Sept.), Kredite 3’775, Übrig 9’838. November = die Buchungen oben
     (Einnahmen 5’686, Konsum 1’639, Kredite 315); Juni mit Malerbetrieb 620, August mit dem Sommerurlaub. */
  const MON12 = ['D', 'J', 'F', 'M', 'A', 'M', 'J', 'J', 'A', 'S', 'O', 'N'];
  const INC = [2100, 3226, 3226, 3226, 3226, 3226, 3316, 3226, 3226, 3226, 3226, 5686];
  const KON = [1850, 1660, 1690, 1700, 1720, 1690, 2330, 1710, 2290, 1700, 1744, 1639];
  const TAX = [1200, 0, 0, 1200, 0, 0, 1200, 0, 0, 1200, 0, 0];
  const CRED = [310, 315, 315, 315, 315, 315, 315, 315, 315, 315, 315, 315];
  const LEFT = INC.map((v, i) => v - KON[i] - TAX[i] - CRED[i]);
  /* Konsum im Monatsmittel nach Kategorie (Summe 1’810) und Budgets */
  const CONSUME = [['wohnen', 395], ['kinder', 336], ['essen', 315], ['energie', 164], ['mobil', 145], ['vers', 126], ['freizeit', 104], ['abo', 59], ['sonst', 166]];
  const BUDGET = { wohnen: 400, kinder: 350, essen: 350, energie: 170, mobil: 160, vers: 130, freizeit: 120, abo: 60 };
  const TOP10 = [['Global Developed World', 24.6], ['Halbleiter Example Corp.', 6.1], ['Arbeitgeber Holding AG', 5.2], ['Solarpark Energie SE', 4.4], ['Nordwind Versorger AG', 3.9], ['World Small Cap', 3.8], ['Emerging Markets IMI', 3.5], ['Muster Nachhaltig Welt', 2.6], ['Alpenbahn Holding AG', 2.3], ['Konsumgüter Example Inc.', 2.0]];
  const REGIONS = [['Europa', 50.9], ['Nordamerika', 38.2], ['Asien-Pazifik', 8.4], ['Schwellenländer', 2.5]];
  const COUNTRIES = [['Vereinigte Staaten', 34.9], ['Deutschland', 18.6], ['Schweiz', 9.8], ['Frankreich', 6.2], ['Japan', 5.1], ['Übrige', 25.4]];
  const SECTORS = [['Technologie', 24.1], ['Finanzen', 15.8], ['Industrie', 14.2], ['Gesundheit', 11.0], ['Versorger', 9.6], ['Konsum', 8.9], ['Übrige', 16.4]];

  /* ---------- Daten-Helfer ---------- */
  const bookings = () => BOOKINGS.filter(b => !S.hidden.has(b.id));
  const catKey = b => S.cats[b.id] || b.cat;
  const catOf = b => CATS[catKey(b)];
  const acc = id => ACC.find(a => a.id === id);
  const bookingById = id => BOOKINGS.find(x => String(x.id) === String(id));
  const READ = new Set(); /* Konten, deren Punkt „Alle gelesen“ gelöscht hat */
  const unread = () => bookings().filter(b => b.isNew && !S.checked.has(b.id));
  const fresh = a => (a.fresh && !READ.has(a.id)) || unread().some(b => b.acc === a.id);
  const groupSum = g => sum(ACC.filter(a => a.g === g), a => a.balance);
  const NET = () => sum(ACC, a => a.balance);
  const LIQUID = () => sum(ACC.filter(a => ['checking', 'savings', 'card'].includes(a.kind)), a => a.balance);
  const FS = {}; /* eigene Umschalter (Zeitraum, Reiter, Währung, Monat im Diagramm) */
  const fs = (k, d) => (FS[k] != null ? FS[k] : d);
  const sign0 = v => (v > 0 ? '+' : '') + n0(v);
  const c2 = v => Math.round(v * 100) / 100;
  /* kaufmännisch runden wie die App (−38.50 → −39); cs.n0 rundet halbe negative Beträge zur Null hin */
  const r0 = v => Math.sign(v) * Math.round(Math.abs(c2(v)));
  /* „Zählt als“ wie die App: Ausgabe, Erstattung, Einnahme, Umbuchung, Sparen, dazu unter „Mehr“ sechs weitere */
  const KINDS = [['spending', 'Ausgabe'], ['refund', 'Erstattung'], ['income', 'Einnahme'], ['transfer', 'Umbuchung'], ['saving', 'Sparen']];
  const KINDS_MORE = [['debt', 'Kredit'], ['tax', 'Steuern'], ['card', 'Kartenabrechnung'], ['loan', 'Privatdarlehen'], ['invest', 'Anlegen'], ['ignore', 'Ignorieren']];
  const KIND = {};
  const kindOf = b => KIND[b.id] || ({ lohn: 'income', kredit: 'debt', sparen: 'saving' }[b.cat] || 'spending');
  const kindName = k => [...KINDS, ...KINDS_MORE].find(x => x[0] === k)[1];
  const monthKey = d => d.slice(0, 7);
  const monthName = k => `${MONL[Number(k.slice(5)) - 1]} ${k.slice(0, 4)}`;

  /* ---------- App-eigene Bausteine (cs.app.finance) ----------
     Kennung: Bank-Logo (erfundene Marken), Händler-Logo (art.js) oder Initialen-Monogramm auf neutraler Fläche, nie Kategorie-Farbe.
     Kennzahl mit Verlauf: eine grosse Zahl, Sparkline mit Achse, nachrangige Werte als Textzeile; auf der Übersicht als eine Zeile.
     Balken: Name und Betrag direkt am Balken, eine Farbe. Monatsdiagramm: Legende oben, Achse 0 und zwei Marken, drei Töne. */
  const LOGOS = { 'Hausverwaltung Muster': 'brandt', 'Stadtwerke Beispiel': 'talbach', 'Example Employer': 'werkhaus' };
  const STOP = new Set(['am', 'im', 'an', 'der', 'die', 'das', 'und', 'GmbH', 'AG']);
  const mono = (who, cls = '') => {
    if (LOGOS[who]) return mark(LOGOS[who], cls);
    const w = who.split(/[\s-]+/).filter(x => !STOP.has(x));
    return `<span class="cs-fin-mono ${cls}" aria-hidden="true">${esc(w.slice(0, 2).map(x => x[0]).join('').toUpperCase())}</span>`;
  };
  const glyph = (ic, cls = '') => `<span class="cs-fin-mono cs-fin-mono--icon ${cls}" aria-hidden="true">${I(ic)}</span>`;
  const bankMark = (a, cls = '') => {
    if (a.art) return mark(a.art, cls);
    if (a.icon) return glyph(a.icon, cls);
    const b = BANKS[a.bank];
    return `<span class="cs-mark ${cls}" style="--cs-mark-bg:${b.bg}" aria-hidden="true"><svg viewBox="0 0 24 24">${b.g}</svg></span>`;
  };
  const bankName = a => (a.bank ? BANKS[a.bank].name : a.art === 'finanzamt' ? 'Finanzamt Musterhausen' : 'Eigener Wert');
  /* Ziele: Gespart für Ziele Januar bis November (Dezember = heutiger Stand) */
  const SAVED = [5120, 5480, 5810, 6050, 6390, 6700, 7020, 7260, 7610, 7980, 8350];
  const MONTHS = [[0, 'Jan.'], [3, 'Apr.'], [6, 'Juli'], [9, 'Okt.'], [11, 'Dez.']];
  const sparkPts = (vals, h = 48, pad = 4) => {
    const lo = Math.min(...vals), hi = Math.max(...vals), span = hi - lo || 1;
    const x = i => i / (vals.length - 1) * 100, y = v => pad + (1 - (v - lo) / span) * (h - 2 * pad);
    return { x, y, pts: vals.map((v, i) => `${x(i).toFixed(2)},${y(v).toFixed(2)}`).join(' ') };
  };
  function spark(vals, labels, aria) {
    const { x, y, pts } = sparkPts(vals);
    const last = vals[vals.length - 1];
    return `<div class="cs-fin-spark"><div class="cs-fin-spark__plot"><svg viewBox="0 0 100 48" preserveAspectRatio="none" role="img" aria-label="${aria}"><polygon class="cs-fin-spark__area" points="0,48 ${pts} 100,48"/><polyline class="cs-fin-spark__line" points="${pts}"/></svg><span class="cs-fin-spark__dot" style="top:${(y(last) / 48 * 100).toFixed(2)}%" aria-hidden="true"></span></div><div class="cs-fin-spark__axis" aria-hidden="true">${labels.map(([i, l]) => `<span style="left:${x(i).toFixed(2)}%">${l}</span>`).join('')}</div></div>`;
  }
  /* aside: Zeitraum-Wähler rechts neben dem Label (wie der Jahr-Wähler im Kopf der App); dann steht die Veränderung unter der Zahl */
  function kpi({ label, value, change, vals, labels, aria, sub, aside, small }) {
    const ch = change ? `<p class="cs-fin-kpi__change">${change}</p>` : '';
    return `<section class="cs-fin-kpi${aside ? ' cs-fin-kpi--aside' : ''}${small ? ' cs-fin-kpi--small' : ''}" aria-label="${label}"><div class="cs-fin-kpi__head"><h2 class="cs-fin-kpi__label">${label}</h2>${aside || ch}</div><p class="cs-fin-kpi__value">${value}</p>${aside ? ch : ''}${vals ? spark(vals, labels, aria) : ''}${sub ? `<p class="cs-fin-kpi__sub">${sub}</p>` : ''}</section>`;
  }
  /* Übersicht (VN 5): Kennzahl als eine Zeile – Label, Zahl und Veränderung links, kleine Linie, Jahr rechts.
     Trägt auch --small (Zahl 22, keine Fläche in E), weil die grosse Kennzahl-Ausprägung der Richtungen hier nicht passt. */
  function kpiLine({ label, value, change, vals, aria, aside }) {
    const { y, pts } = sparkPts(vals, 32, 3);
    return `<section class="cs-fin-kpi cs-fin-kpi--small cs-fin-kpi--line" aria-label="${label}"><div class="cs-fin-kpi__main"><h2 class="cs-fin-kpi__label">${label}</h2><p class="cs-fin-kpi__value">${value}</p><p class="cs-fin-kpi__change">${change}</p></div>
      <div class="cs-fin-kpi__mini"><svg viewBox="0 0 100 32" preserveAspectRatio="none" role="img" aria-label="${aria}"><polygon class="cs-fin-spark__area" points="0,32 ${pts} 100,32"/><polyline class="cs-fin-spark__line" points="${pts}"/></svg><span class="cs-fin-spark__dot" style="top:${(y(vals[vals.length - 1]) / 32 * 100).toFixed(2)}%" aria-hidden="true"></span></div>${aside || ''}</section>`;
  }
  const subVals = list => list.map(([k, v]) => `<span>${k} <b>${v}</b></span>`).join('');
  const eur0 = v => `${n0(v)}${NNB}€`;
  /* Balken: parts [{ name, v (Länge), label (Text rechts), quiet, max? }] */
  const bars = (parts, { max } = {}) => {
    const m = max || Math.max(...parts.map(p => Math.abs(p.v)));
    return `<div class="cs-group cs-fin-bars${parts.some(p => p.max) ? ' cs-fin-bars--budget' : ''}"><ul class="cs-fin-bars__list" role="list">${parts.map(p => `<li class="cs-fin-bars__item${p.quiet ? ' is-quiet' : ''}${p.over ? ' is-over' : ''}"><span class="cs-fin-bars__name">${p.name}</span><span class="cs-fin-bars__value${p.tone ? ' ' + p.tone : ''}">${p.label}</span><span class="cs-fin-bars__track" aria-hidden="true"><span style="width:${Math.min(100, p.v ? Math.max(1.5, Math.abs(p.v) / (p.max || m) * 100) : 0).toFixed(1)}%"></span></span></li>`).join('')}</ul></div>`;
  };
  /* Monatsdiagramm (VN 17): Legende über dem Diagramm, Achse mit 0 und zwei Marken (6K, −4K), Einnahmen über der Null,
     darunter Konsum (App-Farbe) und Steuern & Kredite (dritter Ton). Antippen eines Monats (oder ‹ ›) zeigt seine Werte. */
  const TOP = 6000, BOT = 4000;
  function cols(n) {
    const off = 12 - n;
    const sel = Math.min(11, Math.max(off, fs('col', 11)));
    const out = i => KON[i] + TAX[i] + CRED[i];
    const z = TOP / (TOP + BOT) * 100, h = v => (v / (TOP + BOT) * 100).toFixed(2);
    const mName = i => `${MONL[(i + 11) % 12]} ${i ? 2026 : 2025}`;
    const label = MON12.map((m, i) => i < off ? '' : `${mName(i)}: Einnahmen ${n0(INC[i])}, Konsum ${n0(KON[i])}, Steuern und Kredite ${n0(TAX[i] + CRED[i])}`).filter(Boolean).join('; ');
    const legend = [['up', 'Einnahmen'], ['kon', 'Konsum'], ['tc', 'Steuern & Kredite']].map(([k, l]) => `<span class="cs-fin-legend__item"><i class="cs-fin-legend__sw cs-fin-legend__sw--${k}"></i>${l}</span>`).join('');
    const read = `<div class="cs-fin-read" role="status"><button class="cs-icon-button" type="button" data-action="fin-col" data-id="${sel - 1}" aria-label="Monat davor"${sel <= off ? ' disabled' : ''} data-fk="btn:fin-col-prev">${I('chevL')}</button>
      <p class="cs-fin-read__text"><b>${mName(sel)}</b><span>Einnahmen <b>${n0(INC[sel])}</b></span><span>Konsum <b>${n0(-KON[sel])}</b></span><span>Steuern &amp; Kredite <b>${n0(-(TAX[sel] + CRED[sel]))}</b></span><span>Übrig <b class="${LEFT[sel] >= 0 ? 'cs-tone-positive' : 'cs-tone-negative'}">${sign0(LEFT[sel])}</b></span></p>
      <button class="cs-icon-button" type="button" data-action="fin-col" data-id="${sel + 1}" aria-label="Monat danach"${sel >= 11 ? ' disabled' : ''} data-fk="btn:fin-col-next">${I('chevR')}</button></div>`;
    return `<div class="cs-group cs-fin-cols"><div class="cs-fin-cols__in"><p class="cs-fin-legend" aria-hidden="true">${legend}</p>
      <div class="cs-fin-cols__wrap"><div class="cs-fin-cols__ticks" aria-hidden="true"><span style="top:0">6K</span><span style="top:${z.toFixed(2)}%">0</span><span style="top:100%">${'−'}4K</span></div>
      <div class="cs-fin-cols__plot" role="img" aria-label="Einnahmen und Ausgaben je Monat. ${label}" style="--z:${z.toFixed(2)}%">${INC.map((v, i) => i < off ? '' : `<span class="cs-fin-cols__col${i === sel ? ' is-sel' : ''}" data-action="fin-col" data-id="${i}" aria-hidden="true"><i class="cs-fin-cols__up" style="height:${h(v)}%"></i><i class="cs-fin-cols__kon" style="height:${h(KON[i])}%"></i><i class="cs-fin-cols__tc" style="top:calc(var(--z) + ${h(KON[i])}%);height:${h(TAX[i] + CRED[i])}%"></i></span>`).join('')}</div></div>
      <div class="cs-fin-cols__axis" aria-hidden="true">${MON12.map((m, i) => i < off ? '' : `<span${i === sel ? ' class="is-sel"' : ''}>${m}</span>`).join('')}</div>
      ${read}</div></div>`;
  }
  /* Eigener Umschalter (gleiches Aussehen wie der gemeinsame Segment-Umschalter, eigener Zustand je Sicht) */
  const fseg = (key, opts, cur, label, action = 'fin-seg') => {
    const i = Math.max(0, opts.findIndex(o => o[0] === cur));
    return `<div class="cs-seg-wrap cs-fin-seg${opts.length > 6 ? ' cs-fin-seg--wide' : ''}"><div class="cs-segment" role="group" aria-label="${label}" style="--n:${opts.length};--i:${i}"><span class="cs-segment__thumb" aria-hidden="true"></span>${opts.map(([id, l]) => `<button type="button" aria-pressed="${id === cur}" data-action="${action}" data-id="${key}:${id}" data-fk="fseg:${key}:${id}">${l}</button>`).join('')}</div></div>`;
  };
  const searchBtn = `<button class="cs-icon-button cs-fin-headsearch" type="button" data-action="fin-search" aria-label="Buchungen durchsuchen" data-fk="btn:fin-search">${I('search')}</button>`;
  const picker = (label, what) => `<button class="cs-btn cs-btn--secondary cs-btn--compact cs-fin-picker" type="button" data-action="toast" data-id="${what}: im Entwurf nicht ausgebaut" data-fk="btn:fin-picker">${I('calendar')}<span>${label}</span></button>`;

  /* Buchungszeile (VN 8): Händler, darunter Kategorie und Verwendungszweck (gekürzt), Betrag rechts */
  function bookingRow(b, key = `booking:${b.id}`) {
    const c = catOf(b);
    const open = catKey(b) === 'offen' && b.guess;
    const cat = open ? `<span class="cs-fin-hint">Vorschlag: ${CATS[b.guess].name}</span>${sr(', ' + c.name)}` : `<span class="cs-fin-cat">${c.name}</span>`;
    return row({ key, push: `booking:${b.id}`, menu: `booking:${b.id}`, lead: mono(b.who), title: esc(b.who), dot: b.isNew && !S.checked.has(b.id),
      sub: `${cat}<span class="cs-fin-purpose">${esc(b.purpose)}</span>`, value: n2(b.amount, true), tone: b.amount > 0 ? 'cs-tone-positive' : '', cls: 'cs-row--double cs-fin-booking' });
  }
  const bookingGroup = items => group(items, 'cs-fin-list');
  const accRow = a => row({ key: `account:${a.id}`, push: `account:${a.id}`, lead: bankMark(a), title: `${esc(a.name)}${sr(', ' + bankName(a))}`, dot: fresh(a),
    sub: a.sub ? `<span>${esc(a.sub).replace(/^(\+[\d.]+) %/, '<span class="cs-tone-positive">$1&nbsp;%</span>').replace(' %', '&nbsp;%')}</span>` : '',
    value: n0(a.balance), tone: a.balance < 0 ? 'cs-tone-negative' : '', cls: `${a.sub ? 'cs-row--double ' : ''}cs-fin-account` });
  const groupHead = (g, extra = '') => section(g.name, `<span class="cs-fin-sechead">${extra}<span class="cs-section__side${groupSum(g.id) < 0 ? ' cs-tone-negative' : ''}">${n0(groupSum(g.id))}</span></span>`);
  const groupBlock = g => {
    const rows = ACC.filter(a => a.g === g.id).map(accRow);
    if (g.id === 'alltag') {
      const n = unread().length;
      rows.unshift(
        row({ key: 'fin:all', push: 'buchungen:alle', lead: glyph('inbox'), title: 'Alle Buchungen', dot: n > 0, sub: `<span>${n ? `${n} ungelesen` : 'Alles gelesen'}</span>`, cls: 'cs-row--double cs-fin-account' }),
        row({ key: 'fin:pending', push: 'pending:all', lead: glyph('clock', 'cs-fin-mono--pending'), title: 'Vorgemerkt', sub: `<span>${PENDING.length} noch nicht gebucht</span>`, value: n0(r0(sum(PENDING, p => p.amount))), tone: 'cs-fin-muted', cls: 'cs-row--double cs-fin-account' }));
      /* Vorgemerkt zählt wie in der App nicht zur Gruppensumme (noch nicht gebucht); Betrag deshalb grau */
      const any = unread().length || ACC.some(a => fresh(a));
      return groupHead(g, any ? `<button class="cs-fin-textbtn" type="button" data-action="fin-read-all" data-fk="btn:fin-read-all">${I('check')}<span>Alle gelesen</span></button>` : '') + group(rows, 'cs-fin-list');
    }
    return groupHead(g) + group(rows, 'cs-fin-list');
  };
  function menuCheck(b) {
    const was = S.checked.has(b.id);
    was ? S.checked.delete(b.id) : S.checked.add(b.id);
    refreshTop(); updateTabbar();
    toast(was ? 'Prüfung zurückgenommen' : 'Als geprüft markiert', { action: 'Widerrufen', onAction: () => { was ? S.checked.add(b.id) : S.checked.delete(b.id); refreshTop(); updateTabbar(); } });
  }

  /* ---------- Buchungen (Liste): Vorgemerkt oben, Monatskopf mit Ein und Aus, Tagesköpfe ----------
     Gleiche Ergebnisse für den alten Tab (#finance/list, Suche und Filter der Shell) und die Push-Seite buchungen:alle
     (eigene Suche und Filter, weil die Shell Ergebnisse nur für Tab-Wurzeln neu zeichnet). */
  const CHIPS = [{ id: 'all', label: 'Alle' }, { id: 'new', label: 'Ungelesen' }, { id: 'in', label: 'Eingänge' }, { id: 'offen', label: 'Ohne Kategorie' }, { id: 'essen', label: 'Lebensmittel' }, { id: 'wohnen', label: 'Wohnen' }, { id: 'kinder', label: 'Kinder' }, { id: 'vers', label: 'Versicherungen' }, { id: 'mobil', label: 'Mobilität' }];
  const matcher = st => b => {
    const c = st.chip;
    if (c === 'new' && !(b.isNew && !S.checked.has(b.id))) return false;
    if (c === 'in' && b.amount <= 0) return false;
    if (!['all', 'new', 'in'].includes(c) && catKey(b) !== c) return false;
    const t = (st.q || '').trim().toLowerCase();
    return !t || `${b.who} ${b.purpose} ${catOf(b).name}`.toLowerCase().includes(t);
  };
  const chipList = st => CHIPS.map(c => ({ ...c, count: bookings().filter(matcher({ chip: c.id, q: '' })).length }));
  const daySum = bs => (bs.length > 1 ? `<span class="cs-dayhead__sum">${n0(r0(sum(bs, b => b.amount)))}</span>` : '');
  function listResults(st, emptyFn) {
    const list = bookings().filter(matcher(st));
    const t = (st.q || '').trim().toLowerCase();
    const pend = st.chip === 'all' ? PENDING.filter(p => !t || `${p.who} ${p.purpose}`.toLowerCase().includes(t)) : [];
    if (!list.length && !pend.length) return emptyFn();
    const pendHtml = pend.length ? `<section class="cs-fin-month" aria-label="Vorgemerkt"><h2 class="cs-fin-monthhead"><span>${I('clock')}Vorgemerkt <span class="cs-fin-monthhead__n">${pend.length}</span></span><span class="cs-fin-monthhead__side">${n0(r0(sum(pend, p => p.amount)))}</span></h2>`
      + group(pend.map((p, i) => row({ key: `pend:${i}`, lead: glyph('clock', 'cs-fin-mono--pending'), title: esc(p.who), sub: `<span>${acc(p.acc).name} · ${short(p.day)}</span>`, value: n2(p.amount, true), cls: 'cs-row--double cs-fin-booking cs-fin-pending' })), 'cs-fin-list') + '</section>' : '';
    const months = new Map();
    list.forEach(b => { const k = monthKey(b.day); if (!months.has(k)) months.set(k, []); months.get(k).push(b); });
    return `<div class="cs-listmeta cs-sr" role="status">${list.length} ${list.length === 1 ? 'Buchung' : 'Buchungen'}</div>${pendHtml}` + [...months].map(([k, bs]) => {
      const inc = r0(sum(bs.filter(b => b.amount > 0), b => b.amount)), out = r0(sum(bs.filter(b => b.amount < 0), b => b.amount));
      const days = new Map(); bs.forEach(b => { if (!days.has(b.day)) days.set(b.day, []); days.get(b.day).push(b); });
      return `<section class="cs-fin-month" aria-label="${monthName(k)}"><h2 class="cs-fin-monthhead"><span>${monthName(k)} <span class="cs-fin-monthhead__n">${bs.length}</span></span><span class="cs-fin-monthhead__side">${inc ? `Ein <b class="cs-tone-positive">+${n0(inc)}</b>` : ''}${inc && out ? ' · ' : ''}${out ? `Aus <b>${n0(out)}</b>` : ''}</span></h2>`
        + [...days].map(([d, ds]) => `<h3 class="cs-dayhead"><span>${dayLabel(d)}</span>${daySum(ds)}</h3>${bookingGroup(ds.map(b => bookingRow(b)))}`).join('') + '</section>';
    }).join('');
  }
  const PST = { q: '', chip: 'all' }; /* Zustand der Push-Seite */
  const pushSearch = () => search('Buchungen durchsuchen', PST.q, false).replace(' data-search ', ' data-fin-q ').replace('data-action="clear"', 'data-action="fin-q-clear"').replace(/<button class="cs-search__cancel"[\s\S]*?<\/button>/, '');
  const pushChips = () => chips(chipList(PST), PST.chip).replaceAll('data-action="chip"', 'data-action="fin-chip"');
  const pushEmpty = () => empty('search', PST.q ? `Keine Buchung zu „${esc(PST.q)}“.` : 'Keine Buchung in diesem Filter.', btn('Filter zurücksetzen', { kind: 'secondary', action: 'fin-reset', compact: true }));
  function rerenderPush(sec) {
    const r = sec.querySelector('[data-fin-results]'); if (r) r.innerHTML = listResults(PST, pushEmpty);
    sec.querySelectorAll('[data-action="fin-chip"]').forEach(c => c.setAttribute('aria-pressed', String(c.dataset.id === PST.chip)));
  }
  appEl.addEventListener('input', e => {
    const inp = e.target.closest('[data-fin-q]'); if (!inp) return;
    PST.q = inp.value;
    const sec = inp.closest('.cs-page');
    sec.querySelector('.cs-search__clear').hidden = !inp.value;
    rerenderPush(sec);
  });

  /* Verlauf des Nettovermögens je Zeitraum (erfunden, endet heute bei der Summe der Gruppen) */
  const curve = (n, from, to, wob) => Array.from({ length: n }, (_, i) => i === n - 1 ? to : Math.round(from + (to - from) * Math.pow(i / (n - 1), 1.15) + Math.sin(i * 1.7) * wob));
  const RANGES = (() => {
    const net = NET12[12];
    const mk = (vals, labels, since) => ({ vals, labels, since, d: vals[vals.length - 1] - vals[0] });
    return {
      '1M': mk([168900, 169420, 168710, 169880, net], [[0, '5. Nov.'], [4, 'heute']], 'in 1 Mon.'),
      '6M': mk(NET12.slice(6), [[0, 'Juni'], [3, 'Sept.'], [6, 'heute']], 'in 6 Mon.'),
      YTD: mk(NET12.slice(1), [[0, 'Jan.'], [5, 'Juni'], [11, 'heute']], 'seit Januar'),
      '1J': mk(NET12, [[0, 'Dez. 25'], [6, 'Juni'], [12, 'heute']], 'in 12 Mon.'),
      '3J': mk(curve(13, 121400, net, 1800), [[1, '2024'], [5, '2025'], [9, '2026'], [12, 'heute']], 'in 3 Jahren'),
      '5J': mk(curve(21, 84200, net, 2200), [[1, '2022'], [9, '2024'], [17, '2026'], [20, 'heute']], 'in 5 Jahren'),
      Max: mk(curve(29, 41800, net, 2400), [[0, '2020'], [12, '2023'], [24, '2026'], [28, 'heute']], 'seit 2020'),
    };
  })();

  /* Mehr wie die echte App (VN 7): Wörter, Reihenfolge und Zähler. Buchungen, Planung, Depot und Analyse führen in die
     Sicht (Aktion fin-more), der Rest zeigt den Hinweis der Shell. */
  const MORE = [
    { icon: 'bell', label: 'Hinweise', badge: 7 }, { icon: 'chart', label: 'Bericht' }, { icon: 'arrowDownLeft', label: 'Einkommen' },
    { icon: 'fileCheck', label: 'Verträge &amp; Abos' }, { icon: 'landmark', label: 'Kredite' }, { icon: 'piggy', label: 'Ablösung' },
    { icon: 'trending', label: 'Depot', action: 'fin-more', id: 'depot' }, { icon: 'grid', label: 'Analyse', action: 'fin-more', id: 'analyse' }, { icon: 'stamp', label: 'Steuern', badge: 1 },
    { icon: 'target', label: 'Planung', action: 'fin-more', id: 'planung' }, { icon: 'sunrise', label: 'Vorsorge' }, { icon: 'shield', label: 'Absicherung' },
    { icon: 'receipt', label: 'Buchungen', action: 'fin-more', id: 'buchungen' }, { icon: 'upload', label: 'Daten &amp; Import' },
  ];
  const MORE_GO = { buchungen: 'buchungen:alle', planung: 'planung:ziele', analyse: 'analyse:depot', depot: 'account:depot' };
  /* App-Bereich im Mehr-Sheet (moreExtra der Shell): Währung, Bankdateien, Profil wie die App */
  const moreExtra = () => {
    const cur = fs('cur', 'EUR');
    return `<div class="cs-fin-moreextra"><div class="cs-fin-cur"><span class="cs-fin-cur__label" id="fin-cur-l">Währung</span>${fseg('cur', [['EUR', 'EUR'], ['CHF', 'CHF']], cur, 'Währung', 'fin-cur')}</div>
      ${btn('Bankdateien hinzufügen', { kind: 'secondary', action: 'toast', id: 'Bankdateien hinzufügen: im Entwurf nicht ausgebaut', icon: 'upload', block: true, fk: 'btn:fin-import' })}
      ${group([row({ key: 'fin:profil', action: 'toast', id: 'Profil wechseln: im Entwurf nicht ausgebaut', lead: '<span class="cs-avatar" aria-hidden="true">LO</span>', title: 'Local', sub: '<span>Besitzer</span>', cls: 'cs-row--double', trail: I('chevR', 'cs-i cs-row__chev') })], 'cs-fin-profile')}</div>`;
  };

  /* ---------- Seiten ---------- */
  function listModel() {
    const st = filt('list');
    return {
      title: 'Buchungen',
      sticky: search('Buchungen durchsuchen', st.q, st.searching) + chips(chipList(st), st.chip),
      results: () => listResults(st, () => noHits(st, 'Keine Buchung')),
    };
  }
  function goalsModel() {
    const seg = fs('gseg', 'active');
    const G = D.finance.goals;
    const saved = sum(G, g => g.have), rate = sum(G, g => g.rate);
    return {
      title: 'Planung',
      html: `${kpi({ label: 'Gespart für Ziele', value: `${n0(saved)}${EUR}`, change: `<span class="cs-tone-positive">+${n0(saved - SAVED[0])}${NNB}€</span> seit Januar`,
          vals: [...SAVED, saved], labels: MONTHS, aria: `Gespart Januar bis heute, von ${n0(SAVED[0])} auf ${n0(saved)} Euro`,
          sub: `<span>Monatlich <b>${n0(rate)}${NNB}€</b></span><span>Aktive Ziele <b>${G.length}</b></span>` })}
        ${fseg('gseg', [['active', 'Aktiv'], ['done', 'Erreicht']], seg, 'Ziele filtern')}
        <div data-seg-panel>${seg === 'active'
          ? group(G.map(g => { const p = Math.round(g.have / g.want * 100); return row({ key: `goal:${g.id}`, push: `goal:${g.id}`, title: g.name,
              sub: `<span>${n2(g.rate).replace('.00', '')}${NNB}€ pro Monat · ${p}${NB}%</span>`, value: n2(g.have).replace('.00', ''), meta: `von ${n0(g.want)}`, cls: 'cs-row--goal cs-fin-goal',
              extra: `<span class="cs-progressbar" role="progressbar" aria-label="${g.name}" aria-valuenow="${p}" aria-valuemin="0" aria-valuemax="100"><span style="width:${p}%"></span></span>` }); }))
          : empty('target', 'Noch kein Ziel erreicht. Das nächste ist Geschenke, 78 % geschafft.', btn('Ziel anlegen', { kind: 'secondary', action: 'toast', id: 'Neues Ziel: im Entwurf nicht ausgebaut', icon: 'plus', compact: true }))}</div>`,
    };
  }
  /* KI-Ort von Finance (DE 1): die Vorschläge, auch ohne offene Vorschläge sichtbar */
  const kiEntry = () => cs.suggestEntry('finance') || cs.kiPlace('finance', group([row({ key: 'suggest:finance', push: 'suggest:finance', title: 'Keine offenen Vorschläge', sub: '<span>Neue Buchungen prüfe ich, sobald sie importiert sind</span>', cls: 'cs-row--double' })]), { cls: 'cs-suggest-entry' });
  const roots = {
    home() {
      const net = NET(), d = net - NET12[0];
      return {
        title: 'Übersicht', wide: true,
        actions: searchBtn,
        html: `${kpiLine({ label: 'Nettovermögen', aside: picker('2026', 'Jahr wählen'), value: `${n0(net)}${EUR}`,
            change: `<span class="cs-tone-positive">${sign0(d)}${NNB}€</span> in 12 Mon.`, vals: NET12,
            aria: `Nettovermögen der letzten 12 Monate, von ${n0(NET12[0])} auf ${n0(net)} Euro` })}
        <div class="cs-start-grid"><div>${GROUPS.slice(0, 2).map(groupBlock).join('')}${kiEntry()}</div><div>${GROUPS.slice(2).map(groupBlock).join('')}</div></div>`,
      };
    },
    monat() {
      const dec = bookings().filter(b => b.day >= '2026-12-01');
      const inc = sum(dec.filter(b => b.amount > 0), b => b.amount), out = -sum(dec.filter(b => b.amount < 0), b => b.amount);
      const days = ['2026-12-01', '2026-12-02', '2026-12-03', '2026-12-04', '2026-12-05'];
      let run = 0; const cum = days.map(dd => (run += sum(dec.filter(b => b.day === dd), b => b.amount)));
      const spent = {}; dec.filter(b => b.amount < 0 && kindOf(b) === 'spending').forEach(b => { const k = catKey(b); spent[k] = (spent[k] || 0) - b.amount; });
      const bud = Object.entries(BUDGET).map(([k, max]) => { const v = r0(spent[k] || 0); return { name: CATS[k].name, v, max, label: `${n0(-v)} von ${n0(max)}`, over: v > max }; });
      const open = spent.offen ? [{ name: 'Ohne Kategorie', v: spent.offen, max: Math.max(...Object.values(BUDGET)), label: n0(-spent.offen), quiet: true }] : [];
      const due = P().docs().filter(x => x.due && x.amount < 0 && !S.paid.has(x.id));
      return {
        title: 'Monat', wide: true,
        actions: searchBtn,
        html: `${kpi({ label: 'Dezember bis heute', aside: picker('Dez. 2026', 'Monat wählen'), value: `${sign0(inc - out)}${EUR}`, vals: cum, labels: [[0, '1. Dez.'], [4, 'heute']],
            aria: `Saldo im Dezember Tag für Tag, heute ${n0(inc - out)} Euro`, sub: subVals([['Einnahmen', eur0(inc)], ['Ausgaben', eur0(-out)]]) })}
        <div class="cs-start-grid"><div>
          ${section('Budgets Dezember', sideText(`${n0(-sum(bud, p => p.v))} von ${n0(sum(bud, p => p.max))}`))}${bars([...bud, ...open])}
          ${section('Fällig', sideText(n0(sum(due, x => x.amount))))}${group(due.map(x => P().docRow(x)))}
        </div><div>
          ${section('Buchungen im Dezember', `<a class="cs-section__link" href="${cs.hrefFor('buchungen:alle')}" data-push="buchungen:alle" data-fk="link:buchungen">Alle${sr(' Buchungen')}</a>`)}${bookingGroup(dec.slice(0, 7).map(b => bookingRow(b, `booking:${b.id}:monat`)))}
        </div></div>`,
      };
    },
    vermoegen() {
      const tab = fs('verm', 'konten'), range = fs('vrange', '3J');
      const net = NET(), loans = ACC.filter(a => a.loan), debt = -sum(loans, a => a.balance);
      const R = RANGES[range];
      const before = net - groupSum('kredite');
      let body = '';
      if (tab === 'konten') {
        const parts = GROUPS.filter(g => g.id !== 'kredite').map(g => ({ name: g.name, v: groupSum(g.id), label: n0(groupSum(g.id)) }))
          .concat(ACC.filter(a => a.g === 'kredite').map(a => ({ name: a.name, v: a.balance, label: n0(a.balance), quiet: true })));
        body = `${fseg('vrange', ['1M', '6M', 'YTD', '1J', '3J', '5J', 'Max'].map(x => [x, x]), range, 'Zeitraum')}
          ${kpi({ label: 'Nettovermögen', value: `${n0(net)}${EUR}`, change: `<span class="${R.d >= 0 ? 'cs-tone-positive' : 'cs-tone-negative'}">${sign0(R.d)}${NNB}€</span> ${R.since}`,
            vals: R.vals, labels: R.labels, aria: `Nettovermögen ${R.since}, von ${n0(R.vals[0])} auf ${n0(net)} Euro`,
            sub: subVals([['Vor Krediten', eur0(before)], ['Sofort verfügbar', `${eur0(LIQUID())} <i>Konten + Tagesgeld</i>`], ['Restschuld', `${eur0(debt)} <i>${loans.length} Darlehen</i>`]]) })}
          ${section('Zusammensetzung', sideText(n0(net)))}${bars(parts)}
          ${section('Depot')}${group([row({ key: 'fin:analyse', push: 'analyse:depot', lead: bankMark(acc('depot')), title: 'Analyse', sub: '<span>226 Positionen, Länder, Sektoren</span>', cls: 'cs-row--double cs-fin-account' })], 'cs-fin-list')}`;
      } else if (tab === 'immo') {
        const w = acc('wohnung');
        body = `${kpi({ label: 'Eigenkapital in der Wohnung', value: `${n0(w.balance - debt)}${EUR}`, sub: subVals([['Schätzwert', eur0(w.balance)], ['Restschuld', eur0(debt)]]) })}
          ${section('Wohnung', sideText(n0(w.balance)))}${group([accRow(w)], 'cs-fin-list')}
          ${section('Darlehen', sideText(n0(-debt)))}${group(loans.map(accRow), 'cs-fin-list')}`;
      } else {
        const chf = ACC.filter(a => a.chf);
        body = `${kpi({ label: 'CHF-Position', value: `${n0(sum(chf, a => a.balance))}${EUR}`, sub: subVals([['in Franken', `CHF${NB}${n2(sum(chf, a => a.chf))}`], ['Kurs', '1 CHF = 1.056 €']]) })}
          ${section('Konten in Franken', sideText(n0(sum(chf, a => a.balance))))}${group(chf.map(accRow), 'cs-fin-list')}`;
      }
      return {
        title: 'Vermögen', wide: true, actions: searchBtn,
        html: `${fseg('verm', [['konten', 'Konten'], ['immo', 'Immobilien'], ['chf', 'CHF-Position']], tab, 'Bereich')}${body}`,
      };
    },
    ausgaben() {
      const tab = fs('ausg', 'kat'), range = fs('arange', '12');
      const n = { 3: 3, 12: 12, jahr: 11, alles: 12 }[range];
      const sl = a => a.slice(-n);
      const avg = a => sum(sl(a), v => v) / n;
      const inc = avg(INC), kon = avg(KON), tc = avg(TAX) + avg(CRED), left = avg(LEFT);
      const name = k => (k === 'sonst' ? 'Sonstiges' : CATS[k].name);
      let panel = '';
      if (tab === 'kat') panel = section('Wohin der Konsum geht, im Monat', sideText(n0(-sum(CONSUME, c => c[1])))) + bars(CONSUME.map(([k, v]) => ({ name: name(k), v, max: BUDGET[k], label: BUDGET[k] ? `${n0(-v)} von ${n0(BUDGET[k])}` : n0(-v), quiet: !BUDGET[k] })), { max: Math.max(...Object.values(BUDGET)) });
      else if (tab === 'fluss') panel = section('Geldfluss im Monat', sideText(n0(3345))) + bars([['Konsum', 1810], ['Steuern', 400], ['Kredite', 315], ['Übrig', 820]].map(([k, v]) => ({ name: k, v, label: `${n0(k === 'Übrig' ? v : -v)} · ${Math.round(v / 3345 * 100)}${NB}%`, tone: k === 'Übrig' ? 'cs-tone-positive' : '', quiet: k === 'Übrig' })), { max: 3345 });
      else if (tab === 'verlauf') panel = section('Konsum je Monat', sideText(`Ø ${n0(-sum(KON, v => v) / 12)}`)) + bars(KON.map((v, i) => ({ name: `${MONL[(i + 11) % 12]} ${i ? 2026 : 2025}`, v, label: n0(-v) })).reverse());
      else panel = empty('calendar', 'Ein Anlass: Sommerurlaub Italien (5 Buchungen, −580.70). Markiere Buchungen für Ferien, Umzug oder Feste, dann stehen sie hier gesammelt.');
      return {
        title: 'Ausgaben', wide: true, actions: searchBtn,
        html: `${fseg('arange', [['3', '3 Mon.'], ['12', '12 Mon.'], ['jahr', 'Jahr'], ['alles', 'Alles']], range, 'Zeitraum')}
          ${kpi({ label: 'Übrig pro Monat', value: `${sign0(left)}${EUR}`, change: `<span class="cs-tone-positive">${sign0(sum(sl(LEFT), v => v))}${NNB}€</span> in ${n} Mon.`,
            sub: subVals([['Einnahmen', eur0(inc)], ['Konsum', eur0(-kon)], ['Steuern &amp; Kredite', eur0(-tc)]]) })}
          ${section('Einnahmen und Ausgaben je Monat')}${cols(n)}
          ${fseg('ausg', [['kat', 'Kategorien'], ['fluss', 'Geldfluss'], ['verlauf', 'Verlauf'], ['anlass', 'Anlässe']], tab, 'Auswertung')}
          ${panel}`,
      };
    },
    list: listModel,
    goals: goalsModel,
  };

  /* ---------- Detailseiten ---------- */
  /* Label-Wert-Gruppe wie cs.kv, mit gestapelten Zeilen für lange Werte (Verwendungszweck, Dateiname) */
  const finKv = rows => `<dl class="cs-group cs-kv cs-fin-kv">${rows.filter(Boolean).map(r => {
    const val = r.action
      ? `<button class="cs-kv__btn" type="button" data-action="${r.action}" data-id="${r.id || ''}" data-fk="kv:${r.k}">${r.lead || ''}<span class="cs-kv__value">${r.v}</span>${I('chevR', 'cs-i cs-row__chev')}</button>`
      : r.push ? `<a class="cs-kv__btn" href="${cs.hrefFor(r.push)}" data-push="${r.push}" data-fk="kv:${r.k}">${r.lead || ''}<span class="cs-kv__value">${r.v}</span>${I('chevR', 'cs-i cs-row__chev')}</a>`
        : `${r.lead || ''}<span class="cs-kv__value">${r.v}</span>`;
    return `<div class="cs-kv__row${r.stack ? ' cs-fin-kv--stack' : ''}"><dt>${r.k}</dt><dd>${val}</dd></div>`;
  }).join('')}</dl>`;
  const details = {
    buchungen() {
      return {
        title: 'Buchungen', bar: 'Buchungen', h1: 'bar',
        sticky: pushSearch() + pushChips(),
        html: `<div class="cs-results cs-fin-results" data-fin-results>${listResults(PST, pushEmpty)}</div>`,
      };
    },
    planung() { return { ...goalsModel(), bar: 'Planung', h1: 'bar' }; },
    pending() {
      return {
        title: 'Vorgemerkt', bar: 'Vorgemerkt', h1: 'hero',
        html: `<div class="cs-hero">${glyph('clock', 'cs-fin-mono--lg cs-fin-mono--pending')}<h1 class="cs-hero__title" tabindex="-1">Vorgemerkt</h1><p class="cs-hero__amount">${n2(sum(PENDING, p => p.amount))}${EUR}</p><p class="cs-hero__sub">${PENDING.length} Zahlungen, noch nicht gebucht</p></div>`
          + group(PENDING.map((p, i) => row({ key: `pend:${i}`, lead: mono(p.who), title: esc(p.who), sub: `<span>${dayLabel(p.day)} · ${acc(p.acc).name}</span><span class="cs-fin-purpose">${esc(p.purpose)}</span>`, value: n2(p.amount, true), cls: 'cs-row--double cs-fin-booking' })), 'cs-fin-list'),
      };
    },
    analyse() {
      const tab = fs('anl', 'top');
      const pct = v => `${v.toFixed(1)}${NB}%`;
      const pb = list => bars(list.map(([k, v]) => ({ name: k, v, label: pct(v) })));
      const panel = tab === 'top' ? section('Grösste Positionen', sideText(`Top 10: ${pct(58.4)}`)) + pb(TOP10) + section('Regionen') + pb(REGIONS)
        : tab === 'firmen' ? section('Unternehmen und Fonds', sideText('226 Positionen')) + group(TOP10.map(([k, v], i) => row({ key: `anl:${i}`, lead: mono(k), title: esc(k), value: pct(v), cls: 'cs-fin-account' })), 'cs-fin-list')
        : tab === 'land' ? section('Länder') + pb(COUNTRIES) : section('Sektoren') + pb(SECTORS);
      return {
        title: 'Analyse', h1: 'bar',
        html: `${kpi({ label: 'Positionen in beiden Depots', value: '226', small: true, sub: subVals([['effektiv', '17 gleich grosse'], ['Kosten', `${eur0(36)} im Jahr, TER 0.16${NB}%`]]) })}
          ${fseg('anl', [['top', 'Überblick'], ['firmen', 'Firmen'], ['land', 'Länder'], ['sektor', 'Sektoren']], tab, 'Auswertung')}${panel}`,
      };
    },
    /* Buchungsdetail (VN 4) wie die App: Betrag mit „Ausgabe“ und „2 Quellen“, Sprünge „Alle von …“ und „Alle in …“,
       „Zählt als“ als Zeile mit Auswahl, Verwendungszweck, Konto, Gegenpartei, Kategorie, Finanzguru-Kategorie, Importiert mit */
    booking(id) {
      const b = bookingById(id);
      const c = catOf(b), a = acc(b.acc);
      const checked = S.checked.has(b.id);
      const st = checked ? status('Geprüft', 'positive', 'checkCircle') : b.isNew ? status('Ungelesen', 'accent') : status('Gelesen', 'muted');
      const d = new Date(`${b.day}T12:00:00Z`);
      const long = `${['Sonntag', 'Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag'][d.getUTCDay()]}, ${d.getUTCDate()}.${NB}${MONL[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
      const k = kindOf(b), hasCat = ['spending', 'refund'].includes(k);
      const catVal = catKey(b) === 'offen' && b.guess ? `${c.name}<span class="cs-fin-hint cs-fin-hint--block">Vorschlag: ${CATS[b.guess].name}</span>` : c.name;
      return {
        title: b.who, bar: 'Buchung', h1: 'hero',
        html: `<div class="cs-hero">${mono(b.who, 'cs-mark--lg cs-fin-mono--lg')}<h1 class="cs-hero__title" tabindex="-1">${esc(b.who)}</h1><p class="cs-hero__amount ${b.amount > 0 ? 'cs-tone-positive' : ''}">${n2(b.amount, true)}${EUR}</p><p class="cs-hero__sub">${long} · ${a.name}</p>
            <p class="cs-fin-tags">${st}<span data-pad-ok class="cs-fin-tag">${kindName(k)}</span>${b.sources ? `<span data-pad-ok class="cs-fin-tag cs-fin-tag--accent">${b.sources} Quellen</span>` : ''}</p></div>
          <div class="cs-fin-jumps">${btn(`Alle von ${esc(b.who)}`, { kind: 'secondary', action: 'fin-all', id: `who:${b.id}`, icon: 'search', compact: true, fk: 'btn:fin-all-who' })}${hasCat && catKey(b) !== 'offen' ? btn(`Alle in ${c.name}`, { kind: 'secondary', action: 'fin-all', id: `cat:${b.id}`, icon: 'tag', compact: true, fk: 'btn:fin-all-cat' }) : ''}</div>
          ${finKv([
            { k: 'Zählt als', action: 'fin-kind-sheet', id: String(b.id), v: kindName(k) },
            hasCat ? { k: 'Kategorie', action: 'cat-sheet', id: String(b.id), v: catVal } : null,
            { k: 'Verwendungszweck', v: esc(b.purpose), stack: true },
            { k: 'Konto', v: a.name, lead: bankMark(a, 'cs-mark--xs cs-fin-mono--xs') },
            { k: 'Gegenpartei', v: esc(b.who) },
            b.fg ? { k: 'Finanzguru-Kategorie', v: esc(b.fg) } : null,
            { k: 'Importiert mit', v: `<span class="cs-fin-file">${esc(b.file)}</span>`, stack: true },
            b.receipt ? { k: 'Beleg', push: `receipt:${b.id}`, v: 'Kassenbon, 1 Seite' } : { k: 'Beleg', action: 'toast', id: 'Beleg hinzufügen: im Entwurf nicht ausgebaut', v: '<span class="cs-muted">Hinzufügen</span>' },
          ])}
          <div class="cs-after">${btn('Ausblenden', { kind: 'quiet cs-btn--muted', action: 'hide', id: String(b.id), icon: 'eyeOff' })}</div>`,
        footer: checked ? btn('Prüfung zurücknehmen', { kind: 'secondary', action: 'check', id: String(b.id), block: true }) : btn('Als geprüft markieren', { kind: 'ink', action: 'check', id: String(b.id), block: true, icon: 'check' }),
      };
    },
    cat(id) {
      const b = bookingById(id);
      const cur = catKey(b);
      return {
        title: 'Kategorie', h1: 'bar',
        html: section(`Für ${esc(b.who)}`) + group(Object.entries(CATS).filter(([k]) => !['offen', 'lohn', 'kredit', 'sparen'].includes(k)).map(([k, c]) => row({ key: `pick:${k}`, action: 'pick-cat', id: `${b.id}:${k}`, attrs: `aria-pressed="${k === cur}"`, title: c.name, trail: k === cur ? I('check', 'cs-i cs-tone-accent cs-i--check') : '<span></span>' }))),
      };
    },
    receipt(id) {
      const b = bookingById(id);
      const d = { from: 'brandt', amount: b.amount, pages: 1 };
      return {
        title: 'Kassenbon', bar: 'Kassenbon', h1: 'hero',
        html: `<div class="cs-hero cs-hero--doc">${P().thumb(d, 'cs-thumb--lg')}<h1 class="cs-hero__title" tabindex="-1">Kassenbon ${esc(b.who)}</h1><p class="cs-hero__sub">${dayLabel(b.day)} · 1 Seite</p></div>
          ${cs.kv([{ k: 'Betrag', v: `${n2(b.amount, true)}${NNB}€`, num: true }, { k: 'Erkannt', v: 'Datum, Betrag, Händler' }, { k: 'Ablage', action: 'toast', id: 'Paper öffnet den Beleg', v: 'In Paper öffnen' }])}`,
      };
    },
    account(id) {
      const a = acc(id);
      const list = bookings().filter(b => b.acc === id);
      const g = new Map(); list.forEach(b => { if (!g.has(b.day)) g.set(b.day, []); g.get(b.day).push(b); });
      return {
        title: a.name, bar: a.name, h1: 'hero',
        html: `<div class="cs-hero">${bankMark(a, 'cs-mark--lg cs-fin-mono--lg')}<h1 class="cs-hero__title" tabindex="-1">${esc(a.name)}</h1><p class="cs-hero__amount ${a.balance < 0 ? 'cs-tone-negative' : ''}">${n0(a.balance)}${EUR}</p><p class="cs-hero__sub">${esc(bankName(a))}${a.sub ? ' · ' + esc(a.sub).replace(' %', NB + '%') : ''}</p></div>`
          + (list.length ? [...g].map(([d, bs]) => `<h2 class="cs-dayhead"><span>${dayLabel(d)}</span>${daySum(bs)}</h2>${bookingGroup(bs.map(b => bookingRow(b, `booking:${b.id}:acc`)))}`).join('') : empty('inbox', 'Keine Buchungen in den letzten zwei Monaten.')),
      };
    },
    goal(id) {
      const g = D.finance.goals.find(x => x.id === id);
      const p = Math.round(g.have / g.want * 100);
      const months = Math.ceil((g.want - g.have) / g.rate);
      const end = new Date(Date.UTC(2026, 11 + months, 1));
      return {
        title: g.name, bar: 'Ziel', h1: 'hero',
        html: `<div class="cs-hero"><h1 class="cs-hero__title" tabindex="-1">${g.name}</h1><p class="cs-hero__amount">${n0(g.have)}${EUR}</p><p class="cs-hero__sub">von ${n0(g.want)}${NNB}€ · ${p}${NB}%</p>
            <span class="cs-progressbar cs-progressbar--hero" role="progressbar" aria-label="Fortschritt ${g.name}" aria-valuenow="${p}" aria-valuemin="0" aria-valuemax="100"><span style="width:${p}%"></span></span></div>
          ${cs.kv([{ k: 'Monatlich', v: `${n2(g.rate)}${NNB}€`, num: true }, { k: 'Noch offen', v: `${n2(g.want - g.have)}${NNB}€`, num: true }, { k: 'Erreicht', v: `${MONL[end.getUTCMonth()]} ${end.getUTCFullYear()}` }, { k: 'Konto', v: acc('tages').name, lead: bankMark(acc('tages'), 'cs-mark--xs') }])}`,
        footer: btn('Einzahlung erfassen', { kind: 'ink', action: 'toast', id: 'Einzahlung: im Entwurf nicht ausgebaut', block: true, icon: 'plus' }),
      };
    },
  };

  /* ---------- Vorschläge: Kategorien für Buchungen ohne Kategorie (KI-Ort von Finance, DE 1) ---------- */
  const suggest = {
    sub: 'Kategorien für neue Buchungen', intro: 'Erkannt aus deinen Buchungen. Nichts ändert sich, bevor du übernimmst.',
    list: () => BOOKINGS.filter(b => b.cat === 'offen' && !S.cats[b.id] && !S.hidden.has(b.id) && !S.dismissed.has(`fin${b.id}`)).map(b => {
      const g = CATS[b.guess];
      return { id: `fin${b.id}`, ref: b.id, lead: mono(b.who), title: esc(b.who), value: n2(b.amount, true), from: 'Ohne Kategorie',
        to: g.name, why: b.why, unsure: b.unsure,
        src: { push: `booking:${b.id}`, icon: 'receipt', label: `Buchung vom ${short(b.day)} · ${esc(b.purpose)}` },
        apply: () => { S.cats[b.id] = b.guess; }, undo: () => { delete S.cats[b.id]; }, done: `Kategorie: ${g.name}`,
        edit: () => go(`cat:${b.id}`, `btn:sg-edit:fin${b.id}`) };
    }),
  };

  /* ---------- Kontextmenü ---------- */
  const menus = {
    booking: id => {
      const b = bookingById(id); if (!b) return null;
      const ck = S.checked.has(b.id);
      return { label: b.who, groups: [
        [{ label: ck ? 'Prüfung zurücknehmen' : 'Als geprüft markieren', icon: ck ? 'undo' : 'checkCircle', run: () => menuCheck(b) },
          { label: 'Kategorie ändern', icon: 'tag', run: () => go(`cat:${b.id}`) }],
        [{ label: 'Ausblenden', icon: 'eyeOff', run: (key) => removeRow(key, () => S.hidden.add(b.id), () => S.hidden.delete(b.id), 'Buchung ausgeblendet') }],
      ] };
    },
  };

  /* ---------- Aktionen (data-action) ---------- */
  const topPage = () => appEl.querySelector('.cs-page.is-top');
  /* Buchungen als Push-Seite öffnen; liegt sie schon oben, nur Filter übernehmen */
  const openList = (fk) => {
    const t = topPage();
    if (t && t.querySelector('[data-fin-results]')) { rerenderPush(t); const inp = t.querySelector('[data-fin-q]'); if (inp) inp.value = PST.q; return; }
    go('buchungen:alle', fk);
  };
  const actions = {
    'fin-seg': (b, id) => {
      const [k, v] = id.split(':');
      FS[k] = v;
      const sec = b.closest('.cs-page');
      refreshPage(sec);
      sec.querySelector(`[data-fk="fseg:${CSS.escape(id)}"]`)?.focus({ preventScroll: true });
    },
    'fin-col': (b, id) => {
      FS.col = Number(id);
      const sec = b.closest('.cs-page'), fk = b.getAttribute('data-fk');
      refreshPage(sec);
      if (fk) sec.querySelector(`[data-fk="${fk}"]:not([disabled])`)?.focus({ preventScroll: true });
    },
    'fin-cur': (b, id) => {
      const v = id.split(':')[1];
      FS.cur = v;
      b.closest('.cs-segment').querySelectorAll('button').forEach((x, i) => { x.setAttribute('aria-pressed', String(x === b)); if (x === b) b.closest('.cs-segment').style.setProperty('--i', i); });
      toast(v === 'CHF' ? 'Beträge in Franken: im Entwurf nicht umgerechnet' : 'Beträge in Euro');
    },
    'fin-more': (b, id) => { cs.closeSheet(); if (id === 'buchungen') { PST.q = ''; PST.chip = 'all'; } setTimeout(() => go(MORE_GO[id]), 40); },
    'fin-search': () => {
      const focus = () => setTimeout(() => topPage()?.querySelector('[data-fin-q], [data-search]')?.focus(), 160);
      openList('btn:fin-search'); focus();
    },
    'fin-chip': (b, id) => { PST.chip = PST.chip === id && id !== 'all' ? 'all' : id; const sec = b.closest('.cs-page'); rerenderPush(sec); sec.querySelector(`[data-fk="chip:${CSS.escape(PST.chip)}"]`)?.focus({ preventScroll: true }); },
    'fin-q-clear': b => { PST.q = ''; const sec = b.closest('.cs-page'); const inp = sec.querySelector('[data-fin-q]'); inp.value = ''; b.hidden = true; rerenderPush(sec); inp.focus(); },
    'fin-reset': b => { PST.q = ''; PST.chip = 'all'; const sec = b.closest('.cs-page'); const inp = sec.querySelector('[data-fin-q]'); if (inp) inp.value = ''; sec.querySelector('.cs-search__clear').hidden = true; rerenderPush(sec); sec.querySelector('[data-fk="chip:all"]')?.focus({ preventScroll: true }); },
    'fin-all': (b, id) => {
      const [what, bid] = id.split(':'); const bk = bookingById(bid);
      if (what === 'who') { PST.q = bk.who; PST.chip = 'all'; } else { PST.q = ''; PST.chip = catKey(bk); if (!CHIPS.some(c => c.id === PST.chip)) { PST.q = catOf(bk).name; PST.chip = 'all'; } }
      openList(b.getAttribute('data-fk'));
    },
    'fin-kind-sheet': (b, id) => {
      const bk = bookingById(id), cur = kindOf(bk);
      const opt = ([k, l]) => row({ key: `kind:${k}`, action: 'fin-kind', id: `${bk.id}:${k}`, attrs: `aria-pressed="${k === cur}"`, title: l, trail: k === cur ? I('check', 'cs-i cs-tone-accent cs-i--check') : '<span></span>' });
      listSheet('Zählt als', `<p class="cs-sheet__lead">${esc(bk.who)} · ${n2(bk.amount, true)}${NNB}€. ${bk.fg ? 'Aus der Finanzguru-Kategorie. ' : ''}Was die Buchung ist; eine Kategorie nur bei Ausgaben und Erstattungen.</p>` + group(KINDS.map(opt)) + section(`Mehr (${KINDS_MORE.length})`) + group(KINDS_MORE.map(opt)), b);
    },
    'fin-kind': (b, id) => {
      const [bid, k] = id.split(':');
      const before = KIND[bid];
      KIND[bid] = k;
      cs.closeSheet(); refreshTop();
      toast(`Zählt als: ${kindName(k)}`, { action: 'Widerrufen', onAction: () => { if (before) KIND[bid] = before; else delete KIND[bid]; refreshTop(); } });
    },
    'fin-read-all': () => {
      const ids = unread().map(b => b.id), accs = ACC.filter(a => a.fresh && !READ.has(a.id)).map(a => a.id);
      ids.forEach(i => S.checked.add(i)); accs.forEach(i => READ.add(i));
      refreshTop(); updateTabbar();
      appEl.querySelector('.cs-page.is-top [data-fk="fin:all"]')?.focus({ preventScroll: true });
      toast('Alle als gelesen markiert', { action: 'Widerrufen', onAction: () => { ids.forEach(i => S.checked.delete(i)); accs.forEach(i => READ.delete(i)); refreshTop(); updateTabbar(); } });
    },
    check: (b, id) => {
      const n = Number(id);
      const was = S.checked.has(n);
      setBusy(b, true);
      setTimeout(() => {
        was ? S.checked.delete(n) : S.checked.add(n);
        refreshPage(b.closest('.cs-page'));
        updateTabbar();
        appEl.querySelector('.cs-page.is-top .cs-footer .cs-btn')?.focus({ preventScroll: true });
        toast(was ? 'Prüfung zurückgenommen' : 'Als geprüft markiert');
      }, 600);
    },
    'cat-sheet': (b, id) => {
      const bk = bookingById(id);
      const cur = catKey(bk);
      listSheet('Kategorie', `<p class="cs-sheet__lead">${esc(bk.who)} · ${n2(bk.amount, true)}${NNB}€</p>` + group(Object.entries(CATS).filter(([k]) => !['offen', 'lohn', 'kredit', 'sparen'].includes(k)).map(([k, c]) => row({ key: `pick:${k}`, action: 'pick-cat', id: `${bk.id}:${k}`, attrs: `aria-pressed="${k === cur}"`, title: c.name, trail: k === cur ? I('check', 'cs-i cs-tone-accent cs-i--check') : '<span></span>' }))), b);
    },
    'pick-cat': (b, id) => {
      const [bid, k] = id.split(':');
      const before = S.cats[bid];
      S.cats[bid] = k;
      if (S.sheetOpen) {
        cs.closeSheet(); refreshTop();
        toast(`Kategorie: ${CATS[k].name}`, { action: 'Widerrufen', onAction: () => { if (before) S.cats[bid] = before; else delete S.cats[bid]; refreshTop(); } });
        return;
      }
      back();
      toast(`Kategorie: ${CATS[k].name}`);
    },
    hide: (b, id) => { const n = Number(id); removeFromDetail(() => S.hidden.add(n), () => S.hidden.delete(n), 'Buchung ausgeblendet'); },
  };

  return {
    /* Leiste wie die echte App: Übersicht, Monat, Vermögen, Ausgaben, Mehr. list und goals stehen nur für die alten URLs
       hier (finance.css blendet sie in der Leiste aus); auf dem Desktop stehen sie in der Seitenleiste. */
    tabs: [{ id: 'home', label: 'Übersicht', icon: 'house' }, { id: 'monat', label: 'Monat', icon: 'calendar' }, { id: 'vermoegen', label: 'Vermögen', icon: 'wallet' }, { id: 'ausgaben', label: 'Ausgaben', icon: 'arrows' },
      { id: 'list', label: 'Buchungen', icon: 'receipt' }, { id: 'goals', label: 'Planung', icon: 'target' }],
    more: MORE,
    moreExtra,
    /* Routen: Prüfung, ob eine Route im Hash gültig ist (sonst fällt sie beim Laden weg) */
    routes: {
      buchungen: id => id === 'alle',
      planung: id => id === 'ziele',
      pending: id => id === 'all',
      analyse: id => id === 'depot',
      booking: id => !!bookingById(id),
      cat: id => !!bookingById(id),
      receipt: id => !!bookingById(id)?.receipt,
      account: id => !!acc(id),
      goal: id => D.finance.goals.some(g => g.id === id),
    },
    /* Knopf neben der schwebenden Leiste (D Glas-Suche, E FAB); Zähler am Mehr-Tab wie die App */
    bar: { search: { icon: 'search', label: 'Buchungen durchsuchen', action: 'fin-search' }, fab: { icon: 'search', label: 'Buchungen durchsuchen', action: 'fin-search' }, moreBadge: 4 },
    roots, details, suggest, menus, actions,
    /* Für andere Apps, das Kit und die Summenprüfung (round9c-work/finance-sums.mjs) */
    api: { bookings, catOf, acc, bookingRow, data: { ACC, GROUPS, BOOKINGS, PENDING, NET12, INC, KON, TAX, CRED, CONSUME, BUDGET } },
  };
};
