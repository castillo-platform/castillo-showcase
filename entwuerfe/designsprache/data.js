/* Frei erfundene Demo-Daten. Keine echten Personen, Banken, Arbeitgeber oder Orte. Heute = 2026-12-05. */
const CsData = {
  today: '2026-12-05',
  person: { name: 'Sara Lindner', initials: 'SL', mail: 'sara@beispiel.example' },

  /* ---------------- Finance ---------------- */
  finance: {
    /* Kategorie -> Datenfarbe 1–8 (Einkommen bewusst nicht in der Status-Farbe „positiv“) */
    cats: {
      wohnen: { name: 'Wohnen', icon: 'house', data: 1 },
      essen: { name: 'Lebensmittel', icon: 'cart', data: 2 },
      mobil: { name: 'Mobilität', icon: 'fuel', data: 3 },
      gesund: { name: 'Gesundheit', icon: 'heart', data: 4 },
      frei: { name: 'Freizeit', icon: 'ticket', data: 5 },
      abo: { name: 'Abos', icon: 'repeat', data: 6 },
      energie: { name: 'Energie', icon: 'zap', data: 7 },
      lohn: { name: 'Einkommen', icon: 'briefcase', data: 8 },
      offen: { name: 'Ohne Kategorie', icon: 'tag', data: 0 },
    },
    accounts: [
      { id: 'giro', name: 'Girokonto', mark: 'linden', bank: 'Lindenbank', balance: 4812.4, sub: '' },
      { id: 'tages', name: 'Tagesgeld', mark: 'kranich', bank: 'Kranich Direkt', balance: 18250, sub: '2.1 % Zins' },
      { id: 'karte', name: 'Kreditkarte', mark: 'polaris', bank: 'Polaris Card', balance: -386.15, sub: 'Abrechnung 15. Dez.' },
      { id: 'depot', name: 'Depot', mark: 'ahorn', bank: 'Ahorn Invest', balance: 9129.8, sub: '+3.4 % seit Jan.' },
    ],
    bookings: [
      { id: 1, day: '2026-12-05', who: 'Markthalle Feldmann', cat: 'essen', amount: -84.2, acc: 'giro', isNew: true, purpose: 'Kartenzahlung 05.12. 10:42', receipt: true },
      { id: 2, day: '2026-12-05', who: 'Bäckerei Kornblume', cat: 'essen', amount: -7.9, acc: 'karte', isNew: true, purpose: 'Kartenzahlung 05.12. 08:15' },
      { id: 3, day: '2026-12-04', who: 'Tankstelle am Ring', cat: 'mobil', amount: -68.45, acc: 'karte', purpose: 'Super E10, 39.8 l' },
      { id: 4, day: '2026-12-04', who: 'Streamio', cat: 'offen', guess: 'abo', why: 'Gleicher Betrag wie die 11 Abbuchungen davor, immer am 4.', amount: -12.99, acc: 'karte', purpose: 'Monatsabo Dezember' },
      { id: 5, day: '2026-12-03', who: 'Apotheke am Lindenplatz', cat: 'gesund', amount: -23.6, acc: 'giro', purpose: 'Kartenzahlung 03.12.', receipt: true },
      { id: 6, day: '2026-12-03', who: 'Trattoria Olivo', cat: 'offen', guess: 'frei', why: 'Restaurant. Deine früheren Besuche stehen unter Freizeit.', amount: -46.0, acc: 'karte', purpose: 'Abendessen, 2 Personen' },
      { id: 7, day: '2026-12-01', who: 'Werkhaus Nord GmbH', cat: 'lohn', amount: 3412.55, acc: 'giro', purpose: 'Gehalt Dezember' },
      { id: 8, day: '2026-12-01', who: 'Hausverwaltung Brandt', cat: 'wohnen', amount: -1120.0, acc: 'giro', purpose: 'Miete Dezember, Wohnung 3. OG' },
      { id: 9, day: '2026-12-01', who: 'Stadtwerke Talbach', cat: 'energie', amount: -94.0, acc: 'giro', purpose: 'Abschlag Strom und Gas' },
      { id: 10, day: '2026-11-30', who: 'Buchhandlung Seitenwind', cat: 'frei', amount: -31.5, acc: 'karte', purpose: 'Kartenzahlung 30.11.' },
      { id: 11, day: '2026-11-30', who: 'Markthalle Feldmann', cat: 'essen', amount: -112.35, acc: 'giro', purpose: 'Kartenzahlung 30.11. 17:03' },
      { id: 12, day: '2026-11-29', who: 'Radhaus Kessler', cat: 'offen', guess: 'mobil', unsure: true, why: 'Fahrradladen. Für die Inspektion passt Mobilität, für Zubehör auch Freizeit.', amount: -149.0, acc: 'karte', purpose: 'Inspektion und Kette' },
      { id: 13, day: '2026-11-28', who: 'Erstattung Krankenkasse', cat: 'gesund', amount: 58.2, acc: 'giro', purpose: 'Erstattung Rechnung 10/26' },
      { id: 14, day: '2026-11-27', who: 'Kranich Direkt', cat: 'lohn', amount: 31.9, acc: 'tages', purpose: 'Zinsgutschrift November' },
      { id: 15, day: '2026-11-26', who: 'Ahorn Invest', cat: 'lohn', amount: 250.0, acc: 'depot', purpose: 'Sparplan Welt-ETF' },
    ],
    goals: [
      { id: 'g1', name: 'Notgroschen', icon: 'shield', data: 1, have: 6200, want: 9000, rate: 250 },
      { id: 'g2', name: 'Sommerurlaub', icon: 'plane', data: 3, have: 1450, want: 3000, rate: 200 },
      { id: 'g3', name: 'Neues Fahrrad', icon: 'bike', data: 2, have: 780, want: 1200, rate: 60 },
      { id: 'g4', name: 'Geschenke', icon: 'gift', data: 4, have: 310, want: 400, rate: 40 },
    ],
    more: [
      { icon: 'fileCheck', label: 'Verträge', data: 1 }, { icon: 'receipt', label: 'Steuern', data: 7 },
      { icon: 'chart', label: 'Berichte', data: 2 }, { icon: 'upload', label: 'Import', data: 6 },
      { icon: 'tag', label: 'Kategorien', data: 3 }, { icon: 'repeat', label: 'Regeln', data: 4 },
      { icon: 'bell', label: 'Hinweise', data: 5 }, { icon: 'archive', label: 'Archiv', data: 8 },
    ],
  },

  /* ---------------- Paper (auch Belege in Finance) ---------------- */
  docs: [
    { id: 'p1', title: 'Nebenkostenabrechnung 2025', from: 'brandt', kind: 'Rechnung', date: '2026-12-02', pages: 4, amount: -214.3, due: '2026-12-08', isNew: true },
    { id: 'p2', title: 'Beitragsrechnung Kfz 2027', from: 'nordlicht', kind: 'Versicherung', date: '2026-11-28', pages: 2, amount: -386.0, due: '2026-12-17', isNew: true },
    { id: 'p3', title: 'Rechnung Zahnreinigung', from: 'albers', kind: 'Rechnung', date: '2026-11-10', pages: 1, amount: -96.0, due: '2026-12-01' },
    { id: 'p4', title: 'Lohnabrechnung November', from: 'werkhaus', kind: 'Lohn', date: '2026-11-27', pages: 1, amount: 3412.55, isNew: true },
    { id: 'p5', title: 'Nachtrag zum Mietvertrag', from: 'brandt', kind: 'Vertrag', date: '2026-11-14', pages: 3 },
    { id: 'p6', title: 'Jahresabrechnung Strom und Gas', from: 'talbach', kind: 'Rechnung', date: '2026-11-05', pages: 3, amount: 42.8 },
    { id: 'p7', title: 'Steuerbescheid 2025', from: 'finanzamt', kind: 'Steuer', date: '2026-10-21', pages: 6, amount: 612.0 },
    { id: 'p8', title: 'Hausratversicherung, neue Bedingungen', from: 'nordlicht', kind: 'Versicherung', date: '2026-10-02', pages: 8 },
    { id: 'p9', title: 'Kontoauszug Oktober', from: 'linden', kind: 'Rechnung', date: '2026-11-01', pages: 2 },
  ],
  /* Vorschläge: der Agent beschreibt nur, die App zeichnet sie mit ihren eigenen Bausteinen */
  paperSuggest: [
    { id: 'ps1', doc: 'p2', kind: 'file', from: 'Eingang', to: 'Versicherungen › Auto', why: 'Absender Nordlicht Versicherung, Kennzeichen TB-SL 214 erkannt.' },
    { id: 'ps2', doc: 'p4', kind: 'file', from: 'Eingang', to: 'Lohn 2026', why: 'Wie die Lohnabrechnungen Januar bis Oktober.' },
    { id: 'ps3', doc: 'p1', kind: 'pay', from: 'Offen', to: 'Zahlung vorgemerkt', why: 'Nachzahlung laut Seite 3, fällig am 8. Dezember.', unsure: true },
  ],
  docKinds: { Rechnung: 'receipt', Vertrag: 'fileCheck', Versicherung: 'shield', Steuer: 'landmark', Lohn: 'briefcase' },
  paperMore: [
    { icon: 'scan', label: 'Scannen', data: 1 }, { icon: 'folder', label: 'Ordner', data: 7 },
    { icon: 'users', label: 'Absender', data: 6 }, { icon: 'receipt', label: 'Steuern', data: 3 },
    { icon: 'upload', label: 'Import', data: 2 }, { icon: 'tag', label: 'Schlagworte', data: 5 },
    { icon: 'bell', label: 'Fristen', data: 4 }, { icon: 'archive', label: 'Archiv', data: 8 },
  ],

  /* ---------------- Omni ---------------- */
  omni: {
    /* Kalender: Samstag, 5. Dezember 2026 (Familie, frei erfunden) */
    events: [
      { id: 'e0', title: 'Adventsmarkt Talbach', allDay: true, cal: 'Familie', data: 3 },
      { id: 'e1', title: 'Laufen am See', from: '08:00', to: '08:45', cal: 'Ich', data: 2, place: 'Seeufer' },
      { id: 'e2', title: 'Wochenmarkt', from: '09:30', to: '10:15', cal: 'Haushalt', data: 1, place: 'Marktplatz' },
      { id: 'e3', title: 'Brunch bei Marta', from: '11:00', to: '13:00', cal: 'Familie', data: 6, place: 'Lindenweg 4' },
      { id: 'e4', title: 'Kindergeburtstag Paula', from: '15:00', to: '17:30', cal: 'Familie', data: 6, place: 'Turnhalle Weiher' },
      { id: 'e5', title: 'Kino: Die Schneekönigin', from: '19:30', to: '21:15', cal: 'Ich', data: 5, place: 'Kino am Ring' },
    ],
    tasks: [
      { id: 't1', title: 'Elternabend bestätigen', when: 'Heute', due: 'heute', list: 'Familie', data: 6 },
      { id: 't2', title: 'Nebenkosten prüfen und bezahlen', when: 'Heute', due: 'heute', list: 'Haushalt', data: 1 },
      { id: 't3', title: 'Fahrrad abholen, Radhaus Kessler', when: 'Heute', due: 'bis 18:00', list: 'Erledigungen', data: 3 },
      { id: 't4', title: 'Geschenk für Marta besorgen', when: 'Heute', due: 'überfällig', tone: 'negative', list: 'Familie', data: 6 },
      { id: 't5', title: 'Bücher zurückgeben', when: 'Diese Woche', due: 'Do.', list: 'Erledigungen', data: 3 },
      { id: 't6', title: 'Kfz-Beitrag überweisen', when: 'Diese Woche', due: 'Fr.', list: 'Haushalt', data: 1 },
      { id: 't7', title: 'Wintersachen in den Keller', when: 'Später', due: 'Dez.', list: 'Haushalt', data: 1 },
      { id: 't8', title: 'Urlaub Sommer: Unterkunft suchen', when: 'Später', due: 'Jan.', list: 'Familie', data: 6 },
    ],
    mails: [
      { id: 'm1', from: 'Schule am Weiher', mark: 'schule', subject: 'Elternabend am Dienstag, 19:30', snippet: 'Liebe Eltern, wir laden herzlich zum Elternabend der Klasse 3b ein …', time: '09:12', day: '2026-12-05', unread: true, tags: ['familie'] },
      { id: 'm2', from: 'Hausverwaltung Brandt', mark: 'brandt', subject: 'Nebenkostenabrechnung 2025', snippet: 'Anbei erhalten Sie die Abrechnung für das Jahr 2025. Die Nachzahlung …', time: '08:40', day: '2026-12-05', unread: true, attachment: true, tags: ['rechnung'] },
      { id: 'm3', from: 'Marta Krüger', initials: 'MK', subject: 'Samstag Brunch?', snippet: 'Hättet ihr Lust, am Samstag um elf vorbeizukommen? Ich mache …', time: 'Gestern', day: '2026-12-04', unread: true, tags: ['familie'] },
      { id: 'm4', from: 'Radhaus Kessler', mark: 'radhaus', subject: 'Ihr Fahrrad ist fertig', snippet: 'Die Inspektion ist abgeschlossen. Sie können das Rad ab heute …', time: 'Gestern', day: '2026-12-04', unread: false, tags: [] },
      { id: 'm5', from: 'Nordlicht Versicherung', mark: 'nordlicht', subject: 'Ihre Beitragsrechnung 2027', snippet: 'Wir haben Ihre Kfz-Versicherung für 2027 berechnet. Der Beitrag …', time: 'Mi.', day: '2026-12-02', unread: false, attachment: true, tags: ['rechnung'] },
      { id: 'm6', from: 'Kita Sonnenhof', mark: 'kita', subject: 'Plätzchenbacken am 12. Dezember', snippet: 'Wir backen in diesem Jahr wieder gemeinsam. Bitte gebt bis Mittwoch …', time: 'Di.', day: '2026-12-01', unread: false, tags: ['familie'] },
      { id: 'm7', from: 'Bibliothek Talbach', mark: 'biblio', subject: 'Erinnerung: Rückgabe bis Donnerstag', snippet: 'Drei Medien sind bis Donnerstag, 10. Dezember fällig …', time: 'Mo.', day: '2026-11-30', unread: false, tags: [] },
      { id: 'm8', from: 'Tobias Lenz', initials: 'TL', subject: 'Fotos vom Wochenende', snippet: 'Hier die Bilder vom Ausflug, die schönsten habe ich markiert …', time: '28. Nov.', day: '2026-11-28', unread: false, attachment: true, tags: ['familie'] },
    ],
    suggest: [
      { id: 'os1', mail: 'm6', kind: 'task', title: 'Plätzchenbacken: Teilnahme melden', list: 'Familie', due: 'Mi.', from: 'Mail', to: 'Aufgabe in Familie, bis Mi.', why: 'Die Kita bittet um Rückmeldung bis Mittwoch.' },
      { id: 'os2', mail: 'm1', kind: 'event', title: 'Elternabend Klasse 3b', from: 'Mail', to: 'Termin Di., 8. Dez., 19:30', why: 'Datum und Uhrzeit stehen im Betreff.' },
      { id: 'os3', mail: 'm3', kind: 'reply', title: 'Antwort an Marta Krüger', from: 'Ungelesen', to: 'Zusage senden', why: 'Samstag ist in deinem Kalender frei.', text: 'Liebe Marta, gern, wir kommen am Samstag um elf. Wir bringen Brötchen mit. Viele Grüße, Sara', unsure: true },
    ],
    more: [
      { icon: 'calendar', label: 'Kalender', data: 1 }, { icon: 'users', label: 'Kontakte', data: 6 },
      { icon: 'listChecks', label: 'Listen', data: 2 }, { icon: 'archive', label: 'Archiv', data: 8 },
      { icon: 'tag', label: 'Etiketten', data: 3 }, { icon: 'repeat', label: 'Routinen', data: 4 },
      { icon: 'bell', label: 'Hinweise', data: 5 }, { icon: 'sliders', label: 'Filter', data: 7 },
    ],
  },

  /* ---------------- Cook ---------------- */
  cook: {
    recipes: [
      { id: 'r1', title: 'Pasta mit Ofentomaten und Basilikum', art: 'pasta', min: 25, kcal: 540, tags: ['schnell', 'veggie', 'pasta'], portions: 2, week: true },
      { id: 'r2', title: 'Linsensuppe mit Zitrone', art: 'suppe', min: 40, kcal: 410, tags: ['veggie', 'suppe'], portions: 4, week: true },
      { id: 'r3', title: 'Grüner Salat mit Ofenkürbis', art: 'salat', min: 30, kcal: 380, tags: ['veggie', 'schnell'], portions: 2, week: true },
      { id: 'r4', title: 'Kichererbsen-Curry mit Reis', art: 'curry', min: 35, kcal: 620, tags: ['veggie'], portions: 4, week: true },
      { id: 'r5', title: 'Dinkelbrötchen über Nacht', art: 'brot', min: 20, kcal: 190, tags: ['backen'], portions: 8 },
      { id: 'r6', title: 'Bunte Reisbowl mit Sesam', art: 'bowl', min: 20, kcal: 560, tags: ['schnell'], portions: 2 },
      { id: 'r7', title: 'Kürbissuppe mit Ingwer', art: 'suppe', min: 45, kcal: 330, tags: ['veggie', 'suppe'], portions: 4 },
      { id: 'r8', title: 'Spaghetti aglio e olio', art: 'pasta', min: 15, kcal: 610, tags: ['schnell', 'veggie', 'pasta'], portions: 2 },
    ],
    ingredients: {
      r1: ['250 g Spaghetti', '400 g Kirschtomaten', '2 Zehen Knoblauch', '1 Bund Basilikum', '3 EL Olivenöl', '40 g Parmesan'],
      default: ['1 Zwiebel', '2 Zehen Knoblauch', '1 EL Olivenöl', 'Salz, Pfeffer', '1 Zitrone'],
    },
    shopping: [
      { id: 's1', name: 'Kirschtomaten', qty: '400 g', aisle: 'Obst und Gemüse' },
      { id: 's2', name: 'Basilikum', qty: '1 Bund', aisle: 'Obst und Gemüse' },
      { id: 's3', name: 'Hokkaido-Kürbis', qty: '1', aisle: 'Obst und Gemüse' },
      { id: 's4', name: 'Zitronen', qty: '2', aisle: 'Obst und Gemüse' },
      { id: 's5', name: 'Joghurt natur', qty: '500 g', aisle: 'Kühlregal' },
      { id: 's6', name: 'Parmesan', qty: '100 g', aisle: 'Kühlregal' },
      { id: 's7', name: 'Rote Linsen', qty: '500 g', aisle: 'Vorrat' },
      { id: 's8', name: 'Kichererbsen', qty: '2 Dosen', aisle: 'Vorrat' },
      { id: 's9', name: 'Basmatireis', qty: '1 kg', aisle: 'Vorrat' },
    ],
    more: [
      { icon: 'calendar', label: 'Wochenplan', data: 1 }, { icon: 'basket', label: 'Vorrat', data: 2 },
      { icon: 'bookmark', label: 'Favoriten', data: 4 }, { icon: 'upload', label: 'Import', data: 6 },
      { icon: 'tag', label: 'Schlagworte', data: 3 }, { icon: 'timer', label: 'Timer', data: 7 },
      { icon: 'users', label: 'Haushalt', data: 5 }, { icon: 'archive', label: 'Archiv', data: 8 },
    ],
  },

  /* ---------------- Read ---------------- */
  read: {
    sources: {
      rundschau: { name: 'Talbacher Rundschau' }, wissen: { name: 'Werkstatt Wissen' }, stadtblatt: { name: 'Stadtblatt' },
      fernweh: { name: 'Fernweh Magazin' }, code: { name: 'Code und Kaffee' },
    },
    articles: [
      { id: 'a1', title: 'Warum der neue Radweg am Fluss zwei Jahre länger braucht', src: 'rundschau', scene: 'city', min: 6, day: '2026-12-05', tags: ['stadt'], unread: true },
      { id: 'a2', title: 'Wie Bodenbakterien Stickstoff für Pflanzen binden', src: 'wissen', scene: 'lab', min: 12, day: '2026-12-05', tags: ['wissenschaft', 'lang'], unread: true },
      { id: 'a3', title: 'Drei Tage an der Küste: eine Route ohne Auto', src: 'fernweh', scene: 'sea', min: 9, day: '2026-12-04', tags: ['reisen'], unread: true },
      { id: 'a4', title: 'Kleine Datenbanken, große Wirkung: SQLite im Alltag', src: 'code', scene: 'grid', min: 14, day: '2026-12-04', tags: ['technik', 'lang'], unread: false },
      { id: 'a5', title: 'Streuobstwiesen: Wer die alten Sorten rettet', src: 'stadtblatt', scene: 'hills', min: 7, day: '2026-12-03', tags: ['stadt'], unread: true },
      { id: 'a6', title: 'Das Getreidejahr in fünf Bildern', src: 'wissen', scene: 'field', min: 4, day: '2026-12-02', tags: ['wissenschaft'], unread: false },
      { id: 'a7', title: 'Offline zuerst: Web-Apps, die im Funkloch weiterlaufen', src: 'code', scene: 'grid', min: 11, day: '2026-12-01', tags: ['technik', 'lang'], unread: true },
      { id: 'a8', title: 'Der Markt am Samstag bekommt ein Dach', src: 'rundschau', scene: 'city', min: 3, day: '2026-11-30', tags: ['stadt'], unread: false },
    ],
    more: [
      { icon: 'rss', label: 'Feeds', data: 3 }, { icon: 'bookmark', label: 'Listen', data: 1 },
      { icon: 'newspaper', label: 'Ausgaben', data: 6 }, { icon: 'upload', label: 'Import', data: 2 },
      { icon: 'tag', label: 'Themen', data: 5 }, { icon: 'chart', label: 'Statistik', data: 7 },
      { icon: 'bell', label: 'Hinweise', data: 4 }, { icon: 'archive', label: 'Archiv', data: 8 },
    ],
  },
};
