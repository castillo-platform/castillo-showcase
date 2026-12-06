/* cs · App Paper: Tabs, Seiten, Detailseiten, Vorschläge, Kontextmenü und Aktionen.
   Wird vor app.js geladen und meldet sich bei der Shell an. Diese Datei ist allein bearbeitbar: alles Gemeinsame
   (Zeile, Gruppe, Knöpfe, Navigation, Toast, Sheets) kommt über cs aus app.js (Liste dort, Abschnitt „App-Schnittstelle“).
   Eigene Gestaltung in apps/paper.css (Ebene cs.app.paper), Selektoren unter [data-cs-app="paper"].

   Runde 9 Phase B: Paper bleibt nah an der echten App (platform-upstream/paper, Vorher-Aufnahmen in img/vorher/paper/):
   gleiche Sichten (Start, Ablage, Dokument, Verträge, Eingang durchgehen, Mehr), gleiche Reihenfolge, gleiche Wörter,
   gleiche Demo-Inhalte (aus den E2E-Fixtures der App, Uhr auf dem 16.11.2026, Beträge in CHF).
   Die Demo-Daten dafür stehen unten in V und gehören nur Paper. Finance und Omni zeigen weiter D.docs über die api
   (Fällig, Kassenbon, Mail-Anhang); öffnen sie ein Dokument, zeichnet Paper es mit der bisherigen Detailseite.

   App-eigene Bausteine (Ebene cs.app.paper):
     cs-pp-sheet    Dokument-Blatt im Seitenverhältnis A4, Briefkopf in der Farbe des Absenders, Rechnungen mit
                    Einzahlungsschein; mehrseitig als versetzter Stapel. Ersetzt Icon-Chips vor Dokumentzeilen.
     cs-pp-mono     Absender-Kennung: Initialen auf der Absenderfarbe, eckig (Radius 6), statt Icon in Pastell.
     cs-pp-stamp    Stempel: Status-Marke mit Rahmen (Fristen fehlen, Beendet, Aufbewahrung, Ablageziel).
     cs-pp-figures  Zahlenband: drei Zahlen mit Haarlinien, ohne Kästen (Start, Verträge).
     cs-pp-due      Frist-Zeile: Datum tabellarisch (Tag gross, Monat klein) statt Kalenderblatt, Betrag rechts.
     cs-pp-walk     Eingang durchgehen: „1 von 8“, grosses Blatt, Ablageziel, Ablegen oder Liegen lassen.
     cs-pp-scan     Scannen als Hauptaktion in der Tab-Leiste: Wort plus gefüllte Taste (Radius 10, keine Pille). */
(self.CsAppDefs ||= {}).paper = (cs) => {
  const { D, S, I, NB, NNB, n2, esc, sum, short, days, shy, row, group, section, sideText, stats, chips, search, noHits, segment, btn, capsule, kv, status, empty, ownChip, mark, sr, dot, hrefFor, filt, go, back, toast, live, refreshTop, refreshPage, updateTabbar, removeRow, removeFromDetail, collapseLi, setBusy, flip, backThen, topPage, appEl, RM, listSheet, closeSheet } = cs;
  const NN = ' '; /* schmales festes Leerzeichen zwischen Währung und Betrag */

  /* =====================================================================================================
     Paper-eigene Demo-Daten (wie die Fixtures der echten App; erfunden). Heute für Paper: 16.11.2026.
     ===================================================================================================== */
  const PT = '2026-11-16';
  const SENDERS = {
    SM: { name: 'Stadtwerke Musterhausen', c: '#7a4a1f' }, AT: { name: 'Acme Telecom', c: '#1f6b4f' },
    PO: { name: 'Primarschule Oberbeispielhausen', c: '#5b4a8f' }, GO: { name: 'Gemeinde Oberbeispielhausen', c: '#2f5578' },
    BM: { name: 'Beispielbank Musterhausen', c: '#256b66' }, MV: { name: 'Muster Versicherung', c: '#8a5200' },
    BB: { name: 'Bahnreisen Beispiel', c: '#335d80' }, GB: { name: 'Garage Beispiel', c: '#5e5248' },
    KB: { name: 'Kaminfeger Beispiel', c: '#4a4a4a' }, EF: { name: 'Example Fitness Club', c: '#0f6f70' },
    HM: { name: 'Hallenbad Musterhausen', c: '#235f9c' }, VB: { name: 'Verein Beispielhilfe', c: '#71472a' },
    AN: { name: 'Anna', c: '#585858' }, MU: { name: 'Musterakademie', c: '#62468a' },
    ES: { name: 'Example Streaming', c: '#843553' }, EM: { name: 'Elektro Muster', c: '#6b5300' },
    HB: { name: 'Haustechnik Beispiel', c: '#4f5f26' }, EP: { name: 'Example Properties', c: '#2a6f47' },
    MA: { name: 'Musterhausener Anzeiger', c: '#44447f' }, SB: { name: 'Stadtbibliothek Musterhausen', c: '#4d5560' },
    SV: { name: 'Strassenverkehrsamt Musterhausen', c: '#4d5560' }, PB: { name: 'Passbüro Musterhausen', c: '#4d5560' },
  };
  /* t Titel, s Absender, d Datum, amt Betrag, due Frist, k Art (rechts in der Liste), ty Blatt-Art, p Seiten,
     who Person, inbox: Eingang (wann, Ablageziel) */
  const DOCS = [
    { id: 'd10', t: 'Zugbillett Musterstadt – Lugano', s: 'BB', d: '2026-12-04', amt: 96, k: 'Ticket', ty: 'ticket', p: 1, who: 'Ich' },
    { id: 'p4', t: 'Elternbrief Projektwoche Dezember', s: 'PO', d: '2026-11-13', due: '2026-11-25', k: 'Familie', ty: 'brief', p: 2, who: 'Leo', inbox: ['Samstag', 'Familie › Leo'] },
    { id: 'p6', t: 'Jahresauszug Sparkonto und Fondsdepot per 31.12.2025 mit Steuerverzeichnis', s: 'BM', d: '2026-11-11', k: 'Bank', ty: 'bank', p: 4, inbox: ['Donnerstag', 'Jahre › 2025'] },
    { id: 'p5', t: 'Mitteilung Belagsarbeiten Lindenweg', s: 'GO', d: '2026-11-10', k: 'Brief', ty: 'brief', p: 1, inbox: ['Freitag', 'Jahre › 2026'] },
    { id: 'p2', t: 'Stromrechnung Oktober 2026', s: 'SM', d: '2026-11-09', amt: 86.4, due: '2026-11-30', k: 'Rechnung', ty: 'rechnung', p: 1, inbox: ['heute 07:40', 'Jahre › 2026'], amtLabel: 'Rechnungsbetrag' },
    { id: 'p7', t: 'Prämienrechnung Hausrat April 2027 – März 2028', s: 'MV', d: '2026-11-06', amt: 240, due: '2026-12-01', k: 'Rechnung', ty: 'rechnung', p: 2, inbox: ['Mittwoch', 'Verträge › Muster Versicherung'], amtLabel: 'Prämie' },
    { id: 'p8', t: 'Steuerbescheid 2025', s: 'GO', d: '2026-11-04', amt: 3450, due: '2026-12-04', k: 'Steuern', ty: 'rechnung', p: 3, inbox: ['Dienstag', 'Steuern 2025'], amtLabel: 'Steuerbetrag' },
    { id: 'p3', t: 'Mobilfunk-Rechnung November 2026', s: 'AT', d: '2026-11-03', amt: 49.5, due: '2026-11-30', k: 'Rechnung', ty: 'rechnung', p: 1, inbox: ['heute 06:50', 'Jahre › 2026'], amtLabel: 'Rechnungsbetrag' },
    { id: 'd11', t: 'Einladung Elternabend', s: 'PO', d: '2026-11-02', due: '2026-11-19', k: 'Familie', ty: 'brief', p: 1, who: 'Mia' },
    { id: 'p9', t: 'Erinnerung Winterreifen', s: 'GB', d: '2026-10-28', k: 'Brief', ty: 'brief', p: 1, inbox: ['28.10.', 'Jahre › 2026'] },
    { id: 'd12', t: 'Offerte Hausrat Plus', s: 'MV', d: '2026-10-20', amt: 300, k: 'Angebot, Bestellung', ty: 'vertrag', p: 3 },
    { id: 'd13', t: 'Rechnung Kaminfeger', s: 'KB', d: '2026-10-14', amt: 180, k: 'Rechnung', ty: 'rechnung', p: 1 },
    { id: 'd14', t: 'Stromrechnung September 2026', s: 'SM', d: '2026-10-09', amt: 79.8, k: 'Rechnung', ty: 'rechnung', p: 1 },
    { id: 'd15', t: 'Mobilfunk-Rechnung Oktober 2026', s: 'AT', d: '2026-10-03', amt: 45, due: '2026-10-30', paid: true, k: 'Rechnung', ty: 'rechnung', p: 1 },
    { id: 'd16', t: 'Abfall- und Wassergebühren 2026', s: 'GO', d: '2026-10-02', amt: 320, due: '2026-11-02', k: 'Rechnung', ty: 'rechnung', p: 2 },
    { id: 'd17', t: 'Monatsbeitrag September 2026', s: 'EF', d: '2026-09-20', amt: 69, k: 'Rechnung', ty: 'rechnung', p: 1 },
    { id: 'd18', t: 'Jahresservice Kombi', s: 'GB', d: '2026-09-12', amt: 480, k: 'Rechnung', ty: 'rechnung', p: 2 },
    { id: 'd19', t: 'Stromrechnung August 2026', s: 'SM', d: '2026-09-09', amt: 72.15, k: 'Rechnung', ty: 'rechnung', p: 1 },
    { id: 'd20', t: 'Mobilfunk-Rechnung September 2026', s: 'AT', d: '2026-09-03', amt: 45, due: '2026-09-30', paid: true, k: 'Rechnung', ty: 'rechnung', p: 1 },
    { id: 'd21', t: 'Schwimmkurs Herbst', s: 'HM', d: '2026-09-01', amt: 120, k: 'Rechnung', ty: 'rechnung', p: 1, who: 'Leo' },
    { id: 'd22', t: 'Mobilfunk-Rechnung August 2026', s: 'AT', d: '2026-08-03', amt: 45, due: '2026-08-30', paid: true, k: 'Rechnung', ty: 'rechnung', p: 1 },
    { id: 'd23', t: 'Mobilfunk-Rechnung Juli 2026', s: 'AT', d: '2026-07-03', amt: 45, due: '2026-07-30', paid: true, k: 'Rechnung', ty: 'rechnung', p: 1 },
    { id: 'd24', t: 'Mobilfunk-Rechnung Juni 2026', s: 'AT', d: '2026-06-03', amt: 45, due: '2026-06-30', paid: true, k: 'Rechnung', ty: 'rechnung', p: 1 },
    { id: 'd25', t: 'Zeugnis 1. Semester', s: 'PO', d: '2026-02-02', k: 'Familie', ty: 'brief', p: 2, who: 'Mia' },
    { id: 'd26', t: 'Spendenbestätigung 2025', s: 'VB', d: '2026-01-15', amt: 150, k: 'Abzug', ty: 'brief', p: 1 },
    { id: 'd27', t: 'Mitgliedschaft Fitnessabo', s: 'EF', d: '2025-12-20', amt: 69, k: 'Vertrag', ty: 'vertrag', p: 2 },
    { id: 'd28', t: 'Haushaltsbudget Vorlage', s: 'AN', d: '2025-11-20', k: 'Nachschlagen', ty: 'bank', p: 1 },
    { id: 'd29', t: 'Steuerbescheid 2024', s: 'GO', d: '2025-11-06', amt: 3320, k: 'Steuern', ty: 'rechnung', p: 3 },
    { id: 'd30', t: 'Kursbestätigung Projektmanagement', s: 'MU', d: '2025-06-30', k: 'Diplom, Lebenslauf', ty: 'brief', p: 1, who: 'Ich' },
    { id: 'd31', t: 'Streaming-Abo Nutzungsbedingungen', s: 'ES', d: '2025-06-01', k: 'Vertrag', ty: 'vertrag', p: 6 },
    { id: 'p1', t: 'Hausratversicherung Police', s: 'MV', d: '2025-03-12', amt: 240, k: 'Vertrag', ty: 'vertrag', p: 3, kb: 83, theme: 'Zuhause', amtIs: 'Jahresprämie', art: 'Vertrag oder Police' },
    { id: 'd32', t: 'Mobilfunk-Abo 24 Monate', s: 'AT', d: '2025-02-15', amt: 45, k: 'Vertrag', ty: 'vertrag', p: 4 },
    { id: 'd33', t: 'Kaufbeleg Cargo-Velo', s: 'EM', d: '2024-12-05', amt: 2490, k: 'Rechnung', ty: 'rechnung', p: 1 },
    { id: 'd34', t: 'Wartungsvertrag Wärmepumpe', s: 'HB', d: '2024-09-01', amt: 18, k: 'Vertrag', ty: 'vertrag', p: 3 },
    { id: 'd35', t: 'Bibliotheksausweis', s: 'SB', d: '2024-08-15', due: '2027-08-14', k: 'Amtlich', ty: 'ausweis', p: 1, who: 'Mia' },
    { id: 'd36', t: 'Mietvertrag Wohnung Lindenweg 4', s: 'EP', d: '2023-03-20', amt: 1900, k: 'Vertrag', ty: 'vertrag', p: 8 },
    { id: 'd37', t: 'Mietvertrag Einstellplatz 7', s: 'EP', d: '2023-03-20', amt: 120, k: 'Vertrag', ty: 'vertrag', p: 2 },
    { id: 'd38', t: 'Abo Musterhausener Anzeiger', s: 'MA', d: '2023-01-05', amt: 180, k: 'Vertrag', ty: 'vertrag', p: 1 },
    { id: 'd39', t: 'Fahrzeugausweis Kombi', s: 'SV', d: '2022-04-08', k: 'Amtlich', ty: 'ausweis', p: 1 },
    { id: 'd40', t: 'Pass', s: 'PB', d: '2021-12-21', due: '2026-12-20', k: 'Amtlich', ty: 'ausweis', p: 1, who: 'Leo' },
    { id: 'd41', t: 'Identitätskarte', s: 'PB', d: '2021-06-10', due: '2031-06-09', k: 'Amtlich', ty: 'ausweis', p: 1, who: 'Ich' },
    { id: 'd42', t: 'Pass', s: 'PB', d: '2021-06-01', due: '2031-05-31', k: 'Amtlich', ty: 'ausweis', p: 1, who: 'Mia' },
    { id: 'd43', t: 'Identitätskarte', s: 'PB', d: '2017-02-01', due: '2027-01-31', k: 'Amtlich', ty: 'ausweis', p: 1, who: 'Leo' },
  ];
  const BY = Object.fromEntries(DOCS.map(d => [d.id, d]));
  /* Demnächst (13 in der echten App, die ersten drei sichtbar) */
  const UPCOMING = [
    { id: 'u1', date: '2026-11-02', title: 'Abfall- und Wassergebühren 2026', meta: 'Gemeinde Oberbeispielhausen', amt: 320, doc: 'd16' },
    { id: 'u2', date: '2026-11-19', title: 'Einladung Elternabend', meta: 'Primarschule Oberbeispielhausen · Mia', doc: 'd11' },
    { id: 'u3', date: '2026-11-19', title: 'Example Fitness Club', meta: 'Kündigungsfrist läuft ab', doc: 'd27' },
  ];
  const UPCOMING_TOTAL = 13;
  /* Verträge: Kündigen-bis-Datum, Ende, Betrag pro Zeitraum, Status */
  const CONTRACTS = [
    { id: 'c1', doc: 'd27', s: 'EF', t: 'Mitgliedschaft Fitnessabo', end: '2026-12-19', amt: 69, per: 'Monat', cancel: '2026-11-19', st: 'run' },
    { id: 'c2', doc: 'p1', s: 'MV', t: 'Hausratversicherung Police', end: '2027-03-31', amt: 240, per: 'Jahr', cancel: '2026-12-31', st: 'run' },
    { id: 'c3', doc: 'd32', s: 'AT', t: 'Mobilfunk-Abo 24 Monate', end: '2027-02-14', amt: 45, per: 'Monat', cancel: '2026-12-14', st: 'run' },
    { id: 'c4', doc: 'd36', s: 'EP', t: 'Mietvertrag Wohnung Lindenweg 4', amt: 1900, per: 'Monat', any: 'Frist 3 Monate', st: 'run' },
    { id: 'c5', doc: 'd37', s: 'EP', t: 'Mietvertrag Einstellplatz 7', amt: 120, per: 'Monat', st: 'missing' },
    { id: 'c6', doc: 'd34', s: 'HB', t: 'Wartungsvertrag Wärmepumpe', amt: 18, per: 'Monat', st: 'missing',
      proposal: { cancel: '2027-05-31', end: '2027-08-31', page: 1, terms: 'seit 01.09.2024 · mindestens 3 Jahre · verlängert um 1 Jahr · Frist 3 Monate auf Ende einer Laufzeit' } },
    { id: 'c7', doc: 'd31', s: 'ES', t: 'Streaming-Abo Nutzungsbedingungen', st: 'missing', note: 'Im Text stehen keine Fristen.' },
    { id: 'c8', doc: 'd38', s: 'MA', t: 'Abo Musterhausener Anzeiger', end: '2025-12-31', amt: 180, per: 'Jahr', st: 'ended' },
  ];
  const FOLDERS = ['Jahre › 2026', 'Jahre › 2025', 'Familie › Leo', 'Familie › Mia', 'Verträge', 'Verträge › Muster Versicherung', 'Verträge › Acme Telecom', 'Steuern 2025', 'Garantien › Cargo-Velo', 'Ausweise'];
  const SUGGEST = [
    { id: 'ps1', doc: 'p3', kind: 'file', from: 'Eingang', to: 'Verträge › Acme Telecom', note: '1 Preisänderung', why: `Preis von CHF${NN}45.00 auf CHF${NN}49.50 gestiegen. Gleiche Kundennummer wie das Mobilfunk-Abo.` },
    { id: 'ps2', doc: 'd33', kind: 'file', from: 'Jahre › 2024', to: 'Garantien › Cargo-Velo', note: '1 Garantie endet', why: 'Die Garantie endet am 05.12.2026, zwei Jahre nach dem Kauf.' },
    { id: 'ps3', doc: 'd16', kind: 'pay', from: 'Offen', to: 'Zahlung vormerken', note: '1 Dokument überfällig', why: 'Seit 14 Tagen überfällig. Der Einzahlungsschein steht auf Seite 1.', unsure: true },
  ];
  /* Zustand nur für Paper (getrennt von D.docs, damit Finance und Omni unberührt bleiben) */
  const L = { filed: new Set(), gone: new Set(), folders: {}, paid: new Set(), planned: new Set(), done: new Set(), facets: {}, notice: false };
  S.recent.paper = ['Acme Telecom', 'Steuerbescheid', 'Hausrat'];

  /* ---------- Format ---------- */
  const isPaper = () => S.app === 'paper';
  const pdays = s => days(s) - days(PT);
  const dmy = s => { const [y, m, d] = s.split('-'); return `${d}.${m}.${y}`; };
  const chf = (v, cls = '') => `<span class="cs-pp-amt ${cls}"><span class="cs-pp-cur">CHF</span>${NN}${n2(v)}</span>`;
  const MONS = ['Jan.', 'Feb.', 'März', 'Apr.', 'Mai', 'Juni', 'Juli', 'Aug.', 'Sept.', 'Okt.', 'Nov.', 'Dez.'];
  function rel(s) {
    const n = pdays(s);
    if (n < -1) return `${-n} Tage überfällig`;
    if (n === -1) return 'seit gestern überfällig';
    if (n === 0) return 'heute';
    if (n === 1) return 'morgen';
    if (n <= 30) return `in ${n} Tagen`;
    const a = PT.split('-').map(Number), b = s.split('-').map(Number);
    const m = (b[0] - a[0]) * 12 + b[1] - a[1];
    return m === 1 ? 'nächsten Monat' : `in ${m} Monaten`;
  }
  const sender = k => SENDERS[k] || { name: k, c: '#555' };
  const ini = k => k;

  /* ---------- Bausteine ---------- */
  /* Absender-Kennung: Initialen auf der Absenderfarbe (Kontrast weiss ≥ 4.5 bei allen Farben oben) */
  const mono = (k, cls = '') => `<span class="cs-pp-mono ${cls}" style="--cs-pp-c:${sender(k).c}" aria-hidden="true">${esc(ini(k))}</span>`;
  /* Stempel: Status-Marke mit Rahmen, Ton semantisch */
  const stamp = (label, tone = 'muted') => `<span class="cs-pp-stamp" style="--cs-pp-tone:var(--cs-color-text-${tone})">${label}</span>`;
  /* Zahlenband */
  const figures = items => `<dl class="cs-pp-figures">${items.map(f => `<div class="cs-pp-figure"><dt>${f.label}</dt><dd class="${f.tone ? `cs-tone-${f.tone}` : ''}">${f.value}</dd></div>`).join('')}</dl>`;
  /* Blatt (A4) als SVG: Briefkopf in der Absenderfarbe; Linien je Art; Rechnung mit Einzahlungsschein */
  const hash = s => [...s].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);
  function sheetSvg(d, big) {
    const c = sender(d.s).c, h = hash(d.id + d.t);
    const w = i => 60 + ((h >> (i % 24)) & 63);
    const ln = (y, x = 18, wd = 120, cl = 'l') => `<rect class="cs-pp-${cl}" x="${x}" y="${y}" width="${wd}" height="${big ? 4 : 6}" rx="${big ? 2 : 3}"/>`;
    let s = `<rect class="cs-pp-paper" width="210" height="297"/>`;
    if (d.ty === 'ausweis') {
      s += `<rect x="24" y="70" width="162" height="102" rx="8" fill="${c}" opacity=".14"/><rect x="36" y="86" width="44" height="58" rx="3" class="cs-pp-l2"/>${ln(92, 92, 70, 'l2')}${ln(108, 92, 54)}${ln(122, 92, 62)}${ln(136, 92, 40)}<rect x="24" y="70" width="162" height="14" fill="${c}" opacity=".5"/>`;
      s += `${ln(200, 24, 150)}${ln(214, 24, 120)}${ln(228, 24, 136)}`;
      return `<svg viewBox="0 0 210 297" aria-hidden="true" focusable="false">${s}</svg>`;
    }
    s += `<rect x="18" y="18" width="48" height="16" rx="2" fill="${c}"/>${big ? `<text class="cs-pp-lhmono" x="42" y="29.6" text-anchor="middle">${esc(ini(d.s))}</text>` : ''}${ln(20, 132, 60)}${ln(30, 132, 44)}${ln(40, 132, 52)}`;
    s += `<rect class="cs-pp-l2" x="18" y="62" width="${84 + (h & 31)}" height="${big ? 6 : 9}" rx="${big ? 3 : 4}"/>`;
    if (d.ty === 'rechnung') {
      s += `${ln(84, 18, 70)}<rect class="cs-pp-rule" x="18" y="98" width="174" height="1"/>`;
      for (let i = 0; i < 3; i++) s += ln(108 + i * 13, 18, w(i) + 20) + ln(108 + i * 13, 160, 32);
      s += `<rect class="cs-pp-rule" x="18" y="150" width="174" height="1"/><rect x="132" y="160" width="60" height="${big ? 6 : 8}" rx="3" fill="${c}" opacity=".75"/>`;
      s += `<line class="cs-pp-cut" x1="18" y1="212" x2="192" y2="212"/>`;
      let q = '';
      for (let y = 0; y < 6; y++) for (let x = 0; x < 6; x++) if (((h >> ((x + y * 6) % 28)) ^ (x * y)) & 1 || (x < 2 && y < 2)) q += `<rect x="${24 + x * 8}" y="${226 + y * 8}" width="8" height="8"/>`;
      s += `<g class="cs-pp-qr">${q}</g>${ln(228, 88, 104)}${ln(242, 88, 90)}${ln(256, 88, 104)}${ln(270, 88, 70)}`;
    } else if (d.ty === 'bank') {
      s += `<rect class="cs-pp-rule" x="18" y="84" width="174" height="1"/>`;
      for (let i = 0; i < 9; i++) s += ln(94 + i * 14, 18, w(i)) + ln(94 + i * 14, 156, 36);
      s += `<rect class="cs-pp-rule" x="18" y="226" width="174" height="1"/><rect x="132" y="236" width="60" height="${big ? 6 : 8}" rx="3" fill="${c}" opacity=".75"/>`;
    } else if (d.ty === 'ticket') {
      let q = '';
      for (let y = 0; y < 9; y++) for (let x = 0; x < 9; x++) if (((h >> ((x * 3 + y) % 29)) ^ (x + y)) & 1 || (x < 3 && y < 3)) q += `<rect x="${60 + x * 10}" y="${96 + y * 10}" width="10" height="10"/>`;
      s += `<g class="cs-pp-qr">${q}</g>${ln(206, 18, 150)}${ln(220, 18, 110)}${ln(234, 18, 132)}${ln(248, 18, 90)}`;
    } else {
      const n = d.ty === 'vertrag' ? 11 : 8;
      for (let i = 0; i < n; i++) s += ln(86 + i * 13, 18, i % 4 === 3 ? 110 : 150 + (w(i) % 24));
      s += d.ty === 'vertrag' ? `<path class="cs-pp-sign" d="M22 262c10-12 18-14 22-4s10 8 18-4 14-6 18 2"/>${ln(270, 18, 70)}` : `${ln(256, 18, 64)}`;
    }
    return `<svg viewBox="0 0 210 297" aria-hidden="true" focusable="false">${s}</svg>`;
  }
  /* Korrigierbare Felder: Stift statt Chevron (wie die Federn der echten App) */
  const pens = h => h.split(I('chevR', 'cs-i cs-row__chev')).join(I('pencil', 'cs-i cs-row__chev cs-pp-pen')).replace('class="cs-group cs-kv"', 'class="cs-group cs-kv cs-pp-fields"');
  const sheet = (d, size = 'sm') => `<span class="cs-pp-sheet cs-pp-sheet--${size}${d.p > 1 ? ' is-multi' : ''}">${sheetSvg(d, size === 'lg' || size === 'xl')}</span>`;

  /* ---------- Daten-Helfer (Paper) ---------- */
  const pdocs = () => DOCS.filter(d => !L.gone.has(d.id));
  const pNew = d => !!d.inbox && !L.filed.has(d.id);
  const INBOX_ORDER = ['p2', 'p3', 'p4', 'p5', 'p6', 'p7', 'p8', 'p9']; /* wie in der App: neuestes zuerst */
  const inbox = () => INBOX_ORDER.map(id => BY[id]).filter(d => !L.gone.has(d.id) && pNew(d));
  const target = d => L.folders[d.id] || (d.inbox && d.inbox[1]) || SUGGEST.find(x => x.doc === d.id && x.kind === 'file' && S.applied.has(x.id))?.to || (d.k === 'Vertrag' ? 'Verträge' : `Jahre › ${d.d.slice(0, 4)}`);
  const fileName = d => `${d.d}_${sender(d.s).name}_${d.t}.pdf`;
  const upcoming = () => UPCOMING.filter(u => !L.done.has(u.id) && !L.paid.has(u.doc));
  const contracts = () => CONTRACTS.filter(c => !L.gone.has(c.doc));

  /* ---------- Bisherige Helfer für Finance, Omni und das Kit (D.docs) ---------- */
  const docs = () => D.docs.filter(d => !S.gone.has(d.id));
  const isNewDoc = d => d.isNew && !S.filed.has(d.id);
  const docById = id => D.docs.find(d => d.id === id);
  const markName = id => (Art.MARKS[id] || {}).name || '';
  const kindIcon = k => D.docKinds[k] || 'file';
  const folderOf = d => S.folders[d.id] || (d.kind === 'Versicherung' ? 'Versicherungen' : d.kind === 'Steuer' ? 'Steuern 2025' : d.kind === 'Lohn' ? 'Eingang' : isNewDoc(d) ? 'Eingang' : 'Wohnung');
  const fileTarget = d => S.folders[d.id] || D.paperSuggest.find(x => x.doc === d.id && x.kind !== 'pay')?.to || ({ Versicherung: 'Versicherungen', Steuer: 'Steuern 2025', Lohn: 'Lohn 2026' })[d.kind] || 'Wohnung';
  function dueInfo(d) {
    if (!d.due || S.paid.has(d.id)) return null;
    const n = days(d.due);
    if (n < 0) return { text: `überfällig seit ${short(d.due)}`, short: 'überfällig', tone: 'cs-tone-negative', st: 'negative', icon: 'alert' };
    if (n === 0) return { text: 'heute fällig', short: 'heute', tone: 'cs-tone-warning', st: 'warning', icon: 'clock' };
    return { text: `fällig ${short(d.due)}`, short: `bis ${short(d.due)}`, tone: n <= 7 ? 'cs-tone-warning' : '', st: n <= 7 ? 'warning' : 'muted', icon: 'clock' };
  }
  function thumb(d, cls = '') {
    return `<span class="cs-thumb ${cls}">${Art.doc(d.from, { amount: d.amount, lines: cls ? 9 : 4 })}<span class="cs-thumb__pages" aria-hidden="true">${d.pages}</span></span>`;
  }
  function docRow(d, { showDue = true } = {}) {
    const due = showDue ? dueInfo(d) : null;
    const from = esc(markName(d.from).replace(/^Hausverwaltung |^Stadtwerke /, ''));
    const st = due ? `<b class="cs-row__status ${due.tone}">${due.icon === 'alert' ? I('alert', 'cs-i cs-i--inline') : ''}${due.short}</b> · ` : `${short(d.date)} · `;
    return row({ key: `doc:${d.id}`, push: `doc:${d.id}`, menu: `doc:${d.id}`, lead: thumb(d), title: esc(d.title), dot: isNewDoc(d),
      sub: `${I(kindIcon(d.kind))}<span>${st}${from}</span>${sr(`, ${d.pages} ${d.pages === 1 ? 'Seite' : 'Seiten'}`)}`,
      value: d.amount != null ? n2(d.amount, true) : '', tone: d.amount > 0 ? 'cs-tone-positive' : '', cls: 'cs-row--thumb' });
  }

  /* ---------- Zeilen ---------- */
  /* Dokumentzeile der Ablage: Blatt, Titel, „Absender · Datum“; rechts Betrag oder Frist, darunter die Art */
  function pdocRow(d) {
    const due = d.due && !d.paid && !L.paid.has(d.id) && pdays(d.due) >= -60 ? d.due : null;
    const value = d.amt != null ? chf(d.amt) : due ? `<span class="cs-pp-date">${dmy(due)}</span>` : '';
    const tone = d.amt == null && due ? (pdays(due) < 0 ? 'cs-tone-negative' : pdays(due) <= 14 ? 'cs-tone-warning' : '') : '';
    const meta = d.amt != null && due ? `<span class="cs-pp-date ${pdays(due) < 0 ? 'cs-tone-negative' : pdays(due) <= 14 ? 'cs-tone-warning' : ''}">${dmy(due)}</span>` : esc(d.k);
    return row({ key: `doc:${d.id}`, push: `doc:${d.id}`, menu: `doc:${d.id}`, lead: sheet(d), title: esc(d.t), dot: pNew(d),
      sub: `<span class="cs-pp-from">${esc(sender(d.s).name)}</span><span class="cs-pp-date">·${NB}${dmy(d.d)}</span><span class="cs-pp-kind">${meta}</span>`,
      value: value || '<span></span>', tone, cls: 'cs-row--thumb cs-pp-docrow' });
  }
  /* Frist-Zeile (Start, Demnächst): Datum tabellarisch, Titel, Absender, Textaktionen; rechts Betrag und Fälligkeit */
  function dueRow(u) {
    const n = pdays(u.date), [, m, dd] = u.date.split('-');
    const tone = n < 0 ? 'negative' : n <= 7 ? 'warning' : 'muted';
    return `<li data-id="due:${u.id}" class="cs-pp-dueli"><a class="cs-row cs-pp-due" href="${hrefFor(`doc:${u.doc}`)}" data-push="doc:${u.doc}" data-fk="due:${u.id}">
      <span class="cs-pp-cal" aria-hidden="true"><span class="cs-pp-cal__m">${MONS[Number(m) - 1].slice(0, 3).toUpperCase()}</span><b class="cs-pp-cal__d">${Number(dd)}</b></span>
      <span class="cs-row__body"><span class="cs-row__title">${esc(u.title)}</span><span class="cs-row__subtitle"><span>${esc(u.meta)}</span></span>${sr(`, fällig ${dmy(u.date)}`)}</span>
      <span class="cs-row__end">${u.amt != null ? `<span class="cs-row__value">${chf(u.amt)}</span>` : ''}<span class="cs-row__meta cs-tone-${tone}">${rel(u.date)}</span></span></a>
      <div class="cs-pp-due__acts">${btn('Fertig', { kind: 'quiet cs-pp-textbtn', action: 'pp-done', id: u.id, fk: `btn:done:${u.id}` })}${btn('Nicht für mich', { kind: 'quiet cs-pp-textbtn', action: 'pp-notme', id: u.id, fk: `btn:notme:${u.id}` })}</div></li>`;
  }
  /* „Paper ist aufgefallen“: aufklappbare Zeile, Glyphen in Textfarbe statt Pastell-Chips */
  const NOTICE_ICON = { ps1: 'wallet', ps2: 'alert', ps3: 'clock' };
  function notice(sg) {
    const open = L.notice;
    /* AK 16: eine Zahl statt des Icon-Bündels */
    const glyphs = `<span class="cs-pp-noticecount" aria-hidden="true">${sg.length}</span>`;
    const head = `<li><button class="cs-row cs-pp-noticehead" type="button" data-action="pp-notice" aria-expanded="${open}" aria-controls="pp-notice-list" data-fk="notice:paper"><span class="cs-row__lead">${glyphs}</span><span class="cs-row__body"><span class="cs-row__title">Paper ist aufgefallen</span><span class="cs-row__subtitle"><span>${sg.map(x => x.note).join(' · ')}</span></span></span>${I('chevD', 'cs-i cs-row__chev cs-pp-noticechev')}</button></li>`;
    const items = open ? sg.map(x => row({ key: `notice:${x.id}`, push: 'suggest:paper', lead: I(NOTICE_ICON[x.id] || 'info', 'cs-i cs-row__icon'), liCls: 'cs-li--icon', title: esc(x.note), sub: `<span>${esc(x.why)}</span>`, cls: 'cs-row--double' })) : [];
    return `<div class="cs-pp-notice"><ul class="cs-group" role="list" id="pp-notice-list">${head}${items.join('')}</ul></div>`;
  }
  /* Eingang-Zeile (Start): Blatt, „Inbox-Ordner · wann“, Titel; rechts „Ablegen“ */
  function inboxRow(d) {
    return `<li data-id="in:${d.id}" class="cs-pp-inli"><a class="cs-row cs-pp-in" href="${hrefFor(`doc:${d.id}`)}" data-push="doc:${d.id}" data-menu="doc:${d.id}" aria-keyshortcuts="Shift+F10" data-fk="preview:${d.id}">
      <span class="cs-row__lead">${sheet(d, 'md')}</span><span class="cs-row__body"><span class="cs-row__subtitle"><span>Inbox-Ordner · ${esc(d.inbox[0])}</span></span><span class="cs-row__title cs-row__title--wrap">${shy(esc(d.t))}</span></span></a>
      ${btn('Ablegen', { kind: 'secondary', compact: true, action: 'pp-file', id: d.id, fk: `btn:file:${d.id}`, attrs: `aria-label="${esc(d.t)} ablegen in ${esc(target(d))}"` })}</li>`;
  }
  /* Vertragszeile: Kennung, Absender, Vertrag und Ende; rechts Kündigen-bis farbig und relativ */
  function contractRow(c) {
    const d = BY[c.doc], n = c.cancel ? pdays(c.cancel) : null;
    const line = [c.st === 'ended' ? `beendet ${dmy(c.end)}` : c.end ? `endet ${dmy(c.end)}` : '', c.amt != null ? `${chf(c.amt)} pro ${c.per}` : ''].filter(Boolean).join(' · ');
    let value = '', meta = '', tone = '', metaTone = '';
    if (c.cancel) { value = `<span class="cs-pp-date">${dmy(c.cancel)}</span>`; meta = rel(c.cancel); tone = metaTone = n <= 30 ? 'cs-tone-negative' : 'cs-tone-warning'; }
    else if (c.any) { value = 'Jederzeit'; meta = c.any; tone = 'cs-tone-positive'; }
    else if (c.st === 'missing') value = stamp('Fristen fehlen', 'warning');
    else if (c.st === 'ended') value = stamp('Beendet');
    const after = c.proposal ? `<div class="cs-pp-proposal"><p class="cs-pp-proposal__head"><span>Vorschlag, Seite ${c.proposal.page}</span></p>
        <p class="cs-pp-proposal__main">Kündigen bis <span class="cs-pp-date">${dmy(c.proposal.cancel)}</span>, endet <span class="cs-pp-date">${dmy(c.proposal.end)}</span></p>
        <p class="cs-pp-proposal__terms">${c.proposal.terms}</p>
        <div class="cs-pp-proposal__acts">${btn('Übernehmen', { kind: 'secondary', compact: true, action: 'toast', id: 'Fristen übernommen', fk: `btn:prop-ok:${c.id}` })}${btn('Anpassen', { kind: 'quiet', compact: true, action: 'toast', id: 'Anpassen: im Entwurf nicht ausgebaut', fk: `btn:prop-edit:${c.id}` })}</div></div>`
      : c.note ? `<p class="cs-pp-proposal cs-pp-proposal--note">${c.note}</p>` : '';
    return row({ key: `ct:${c.id}`, push: `doc:${c.doc}`, lead: mono(c.s), title: esc(sender(c.s).name), wrap: false,
      sub: `<span>${esc(c.t)}</span>`, snippet: line, value, tone, meta, metaTone, cls: 'cs-pp-ctrow', after });
  }

  /* ---------- Ablegen ---------- */
  function filePaper(id) {
    const d = BY[id], to = target(d);
    const sec = topPage(), th = sec.querySelector('.cs-pp-walk .cs-pp-sheet');
    if (S.busy || !th) return;
    th.insertAdjacentHTML('beforeend', `<span class="cs-stamp" aria-hidden="true"><b>Abgelegt</b><span>${esc(to.split(' › ').pop())}</span></span>`);
    th.getBoundingClientRect(); th.classList.add('is-stamped');
    sec.querySelectorAll('.cs-footer .cs-btn').forEach(b => b.setAttribute('disabled', ''));
    live(`Abgelegt in ${to}`);
    setTimeout(() => {
      backThen((below) => {
        const leaving = [...below.querySelectorAll(`[data-push="doc:${id}"]`)].map(x => x.closest('li'));
        flip(below, () => { L.filed.add(id); L.folders[id] = to; refreshPage(below); updateTabbar(); if (!below.contains(document.activeElement)) below.querySelector('h1')?.focus({ preventScroll: true }); }, leaving);
      });
      toast(`Abgelegt in ${to}`, { icon: 'folder', action: 'Widerrufen', onAction: () => { L.filed.delete(id); delete L.folders[id]; refreshTop(); updateTabbar(); } });
    }, RM.matches ? 300 : 820);
  }
  function fileLegacy(id) {
    const d = docById(id), to = fileTarget(d);
    const sec = topPage(), th = sec.querySelector('.cs-hero--doc .cs-thumb');
    if (S.busy || !th) return;
    th.insertAdjacentHTML('beforeend', `<span class="cs-stamp" aria-hidden="true"><b>Abgelegt</b><span>${esc(to.split(' › ').pop())}</span></span>`);
    th.getBoundingClientRect(); th.classList.add('is-stamped');
    sec.querySelector('.cs-footer .cs-btn')?.setAttribute('disabled', '');
    live(`Abgelegt in ${to}`);
    setTimeout(() => {
      backThen((below) => {
        const leaving = [...below.querySelectorAll(`[data-push="doc:${id}"]`)].map(x => x.closest('li'));
        flip(below, () => { S.filed.add(id); S.folders[id] = to; refreshPage(below); updateTabbar(); if (!below.contains(document.activeElement)) below.querySelector('h1')?.focus({ preventScroll: true }); }, leaving);
      });
      toast(`Abgelegt in ${to}`, { icon: 'folder', action: 'Widerrufen', onAction: () => { S.filed.delete(id); delete S.folders[id]; refreshTop(); updateTabbar(); } });
    }, RM.matches ? 300 : 820);
  }

  /* ---------- Suche in der Ablage ---------- */
  const FACETS = [
    { id: 'art', label: 'Art', of: d => d.k },
    { id: 'jahr', label: 'Jahr', of: d => d.d.slice(0, 4) },
    { id: 'person', label: 'Person', of: d => d.who || '' },
    { id: 'absender', label: 'Absender', of: d => sender(d.s).name },
  ];
  const facetOk = d => FACETS.every(f => !L.facets[f.id] || f.of(d) === L.facets[f.id]);
  const textOk = (d, t) => !t.trim() || `${d.t} ${sender(d.s).name} ${d.k} ${dmy(d.d)}`.toLowerCase().includes(t.trim().toLowerCase());
  function facetBar() {
    return `<div class="cs-chips-wrap cs-pp-facets"><div class="cs-chips" role="group" aria-label="Filter">${FACETS.map(f => {
      const v = L.facets[f.id];
      return `<button class="cs-chip" type="button" aria-pressed="${!!v}" aria-haspopup="dialog" data-action="pp-facet" data-id="${f.id}" data-fk="facet:${f.id}"><span class="cs-chip__pill">${v ? esc(v) : f.label}${I('chevD', 'cs-i cs-pp-chev')}</span>${v ? sr(`, ${f.label}`) : ''}</button>`;
    }).join('')}<button class="cs-chip cs-pp-facetmore" type="button" data-action="toast" data-id="Weitere Filter: im Entwurf nicht ausgebaut" aria-label="Weitere Filter" data-fk="facet:more"><span class="cs-chip__pill">${I('ellipsis')}</span></button></div></div>`;
  }
  const VIEWS = [{ id: 'steuern', label: 'Steuern 2025', q: 'Steuer', icon: 'folder', kind: 'Mappe' }, { id: 'acme', label: 'Acme-Rechnungen', q: 'Mobilfunk-Rechnung', icon: 'search', kind: 'Gespeicherte Suche' }];

  /* =====================================================================================================
     Seiten
     ===================================================================================================== */
  /* KI-Ort von Paper (DE 1): „Fragen“ als Eingabepille auf dem Start; beim Lesen neuer Dokumente läuft die Lichtkante (E),
     leise in F, sonst nur der Text. */
  const askPill = n => cs.kiPlace('paper', `<a class="cs-pp-ask" href="${hrefFor(null, 'ask')}" data-tab="ask" data-fk="btn:ask-pill">${I('help')}<span class="cs-pp-ask__text" data-ki-done>Frag deine Ablage</span><span class="cs-pp-ask__text" data-ki-busy>Paper liest ${n} neue Dokumente …</span></a>`, { cls: 'cs-pp-askwrap', key: 'ask', radius: 'var(--cs-search-radius)' });
  const searchBtn = `<a class="cs-icon-button" href="#" data-tab="list" data-fk="btn:pp-search" aria-label="Suchen">${I('search')}</a>`;
  const roots = {
    home() {
      const neu = inbox(), up = upcoming();
      const week = up.filter(u => pdays(u.date) >= 0 && pdays(u.date) <= 7).length, over = up.filter(u => pdays(u.date) < 0).length;
      const sg = SUGGEST.filter(x => !S.applied.has(x.id) && !S.dismissed.has(x.id));
      const rest = UPCOMING_TOTAL - (UPCOMING.length - up.length);
      return {
        title: 'Start', actions: searchBtn.replace('href="#"', `href="${hrefFor(null, 'list')}"`),
        html: `${figures([{ label: 'Im Eingang', value: neu.length }, { label: 'Diese Woche fällig', value: week, tone: week ? 'warning' : '' }, { label: 'Überfällig', value: over, tone: over ? 'negative' : '' }])}
          ${askPill(neu.length)}
          ${section('Demnächst', sideText(`${rest}`)).replace('cs-section', 'cs-section cs-pp-head')}
          ${up.length ? group([...up.map(dueRow), row({ key: 'due:all', action: 'toast', id: 'Alle Fristen: im Entwurf nicht ausgebaut', title: `Alle ${rest} zeigen`, cls: 'cs-pp-morerow', trail: I('chevR', 'cs-i cs-row__chev') })], 'cs-pp-duegroup') : empty('checkCircle', 'Nichts fällig in den nächsten Wochen.')}
          ${sg.length ? notice([...sg].reverse()) : ''}
          <div class="cs-section cs-pp-head cs-pp-inhead"><h2>Eingang</h2>${neu.length ? `<span class="cs-pp-inhead__acts">${btn(`${neu.length} ablegen`, { kind: 'ink', compact: true, action: 'pp-file-all', icon: 'check', fk: 'btn:file-all' })}<button class="cs-icon-button cs-pp-plus" type="button" data-action="toast" data-id="Hinzufügen: im Entwurf nicht ausgebaut" data-fk="btn:add" aria-label="Dokument hinzufügen">${I('plus')}</button></span>` : ''}</div>
          ${neu.length ? group([...neu.slice(0, 5).map(inboxRow), row({ key: 'in:walk', push: `doc:${neu[0].id}`, title: `Alle ${neu.length} durchgehen`, cls: 'cs-pp-morerow' })], 'cs-pp-ingroup') : empty('checkCircle', 'Der Eingang ist leer. Neues erscheint hier, sobald es gescannt oder gemailt ist.')}
          ${section('Zu prüfen').replace('cs-section', 'cs-section cs-pp-head')}${group([row({ key: 'pp:review', action: 'toast', id: 'Prüfen: im Entwurf nicht ausgebaut', title: '2 Dokumente brauchen eine Art.', sub: '<span>Eins nach dem anderen: Seite ansehen, wählen, was es ist.</span>', cls: 'cs-row--double', trail: `<span class="cs-pp-link">Prüfen</span>` })])}`,
      };
    },
    list() {
      const st = filt('list');
      const seg = st.seg || 'docs';
      const senders = [...new Set(pdocs().map(d => d.s))];
      const things = [{ id: 'th1', t: 'Cargo-Velo', sub: '2 Dokumente · Garantie bis 05.12.2026' }, { id: 'th2', t: 'Kombi', sub: '3 Dokumente · Service im September' }];
      const box = search('Ablage durchsuchen', st.q, st.searching).replace('placeholder="Suchen"', 'placeholder="Beschreib es: «Rechnungen über 100 dieses Jahr»"');
      return {
        title: 'Ablage', count: pdocs().length, actions: '',
        sticky: box,
        html: `<ul class="cs-pp-views" role="list">${VIEWS.map(v => `<li><button class="cs-pp-view" type="button" data-action="pp-view" data-id="${v.id}" data-fk="view:${v.id}">${I(v.icon, 'cs-i cs-pp-view__glyph')}<span class="cs-pp-view__title">${sr(`${v.kind}: `)}${v.label}</span><span class="cs-pp-view__meta">${pdocs().filter(d => textOk(d, v.q) && (v.id !== 'steuern' || d.d.startsWith('2025') || /2025/.test(d.t))).length} Dokumente</span></button></li>`).join('')}</ul>
          ${segment([{ id: 'docs', label: `Dokumente ${pdocs().length}` }, { id: 'senders', label: `Absender ${senders.length}` }, { id: 'things', label: `Dinge ${things.length}` }], seg, 'Ablage zeigen')}`,
        results: () => {
          if (st.searching && !st.q.trim()) {
            const rec = S.recent.paper;
            if (!rec.length) return `<div class="cs-empty">${I('search')}<p>Suche nach Titel, Absender oder Art, zum Beispiel „Versicherung“.</p></div>`;
            return section('Zuletzt gesucht', `<button class="cs-section__link" type="button" data-action="recent-clear" data-fk="btn:recent-clear">Alle löschen</button>`)
              + group(rec.map(t => row({ key: `recent:${t}`, action: 'recent-pick', id: t, lead: I('clock', 'cs-i cs-row__icon'), title: esc(t), trail: I('arrowUpRight', 'cs-i cs-row__chev'), liCls: 'cs-li--icon' })));
          }
          if (seg === 'senders') {
            const l = senders.filter(k => textOk({ t: '', s: k, k: '', d: '2026-01-01' }, st.q));
            if (!l.length) return noHits(st, 'Kein Absender');
            return group(l.map(k => row({ key: `snd:${k}`, action: 'toast', id: `${sender(k).name}: im Entwurf nicht ausgebaut`, lead: mono(k), title: esc(sender(k).name), value: `${pdocs().filter(d => d.s === k).length}`, tone: 'cs-muted', trail: I('chevR', 'cs-i cs-row__chev') })), 'cs-pp-sndgroup');
          }
          if (seg === 'things') return group(things.map(x => row({ key: `thing:${x.id}`, action: 'toast', id: `${x.t}: im Entwurf nicht ausgebaut`, title: x.t, sub: `<span>${x.sub}</span>`, cls: 'cs-row--double', trail: I('chevR', 'cs-i cs-row__chev') })));
          const list = pdocs().filter(d => facetOk(d) && textOk(d, st.q)).sort((a, b) => b.d.localeCompare(a.d));
          if (!list.length) return facetBar() + noHits(st, 'Kein Dokument');
          const years = [...new Set(list.map(d => d.d.slice(0, 4)))];
          return facetBar() + years.map(y => {
            const l = list.filter(d => d.d.startsWith(y));
            return `<div class="cs-section cs-pp-year"><h2>${y}</h2><span class="cs-section__side">${l.length} ${l.length === 1 ? 'Dokument' : 'Dokumente'}</span></div>${group(l.map(pdocRow), 'cs-pp-docgroup')}`;
          }).join('');
        },
      };
    },
    scan() {
      return {
        title: 'Scannen',
        html: `<div class="cs-pp-scan"><div class="cs-pp-scan__frame" aria-hidden="true"><svg viewBox="0 0 210 297" preserveAspectRatio="none"><path d="M6 40V6h34M170 6h34v34M204 257v34h-34M40 291H6v-34"/></svg><span class="cs-pp-scan__ghost">${sheetSvg({ id: 'scan', t: '', s: 'AN', ty: 'brief', p: 1 }, true)}</span></div>
          <p class="cs-pp-scan__hint">Leg das Blatt auf eine dunkle Fläche. Paper findet die Ränder selbst und legt mehrere Seiten zu einem Dokument zusammen.</p></div>
          ${group([row({ key: 'scan:files', action: 'toast', id: 'Aus Dateien: im Entwurf nicht ausgebaut', lead: I('upload', 'cs-i cs-row__icon'), liCls: 'cs-li--icon', title: 'PDF aus Dateien wählen', trail: I('chevR', 'cs-i cs-row__chev') }), row({ key: 'scan:mail', action: 'toast', id: 'Weiterleiten: im Entwurf nicht ausgebaut', lead: I('mail', 'cs-i cs-row__icon'), liCls: 'cs-li--icon', title: 'Per Mail an den Inbox-Ordner', sub: '<span>inbox@paper.beispiel</span>', cls: 'cs-row--double', trail: I('chevR', 'cs-i cs-row__chev') })])}`,
        footer: btn('Foto aufnehmen', { kind: 'primary', action: 'toast', id: 'Kamera zum Scannen: im Entwurf nicht ausgebaut', block: true, icon: 'scan', fk: 'btn:shoot' }),
      };
    },
    ask() {
      const qs = ['Wann kann ich den Mietvertrag Einstellplatz 7 kündigen?', 'Was habe ich 2026 für Strom bezahlt?', 'Welche Ausweise laufen nächstes Jahr ab?', 'Wo ist die Police der Hausratversicherung?'];
      return {
        title: 'Fragen',
        html: `<p class="cs-pp-askintro">Frag in deinen Worten. Die Antwort nennt die Dokumente, aus denen sie stammt.</p>${section('Zum Beispiel')}${group(qs.map((q, i) => row({ key: `ask:${i}`, action: 'toast', id: 'Fragen: im Entwurf nicht ausgebaut', title: q, wrap: true, trail: I('arrowUpRight', 'cs-i cs-row__chev') })))}`,
      };
    },
    due() {
      const st = filt('due');
      const all = contracts();
      const run = all.filter(c => c.st === 'run'), soon = all.filter(c => c.cancel && pdays(c.cancel) <= 92), miss = all.filter(c => c.st === 'missing');
      const match = (c, ch = st.chip) => (ch === 'all' || c.st === ch) && (!st.q.trim() || `${sender(c.s).name} ${c.t}`.toLowerCase().includes(st.q.trim().toLowerCase()));
      const box = search('Verträge durchsuchen', st.q, st.searching).replace('placeholder="Suchen"', 'placeholder="Verträge durchsuchen"');
      return {
        title: 'Verträge', count: all.length, actions: '',
        html: `${figures([{ label: 'Laufend', value: run.length }, { label: 'Kündbar in 3 Monaten', value: soon.length, tone: soon.length ? 'warning' : '' }, { label: 'Fristen fehlen', value: miss.length, tone: miss.length ? 'negative' : '' }])}<div class="cs-pp-ctsearch">${box}</div>`,
        results: () => {
          const ch = chips([{ id: 'all', label: 'Alle' }, { id: 'run', label: 'Laufend' }, { id: 'ended', label: 'Beendet' }, { id: 'missing', label: 'Fristen fehlen' }], st.chip);
          const l = all.filter(c => match(c));
          const offer = BY.d12 && !L.gone.has('d12') && st.chip === 'all' && !st.q.trim();
          return `${ch}<p class="cs-pp-note">Das Modell ist hier nicht eingerichtet: Fristen beim Vertrag erfassen.</p>
            ${l.length ? group(l.map(contractRow), 'cs-pp-ctgroup') : noHits(st, 'Kein Vertrag')}
            ${offer ? `${section('Nicht als Vertrag gezählt', sideText('1'))}<p class="cs-pp-note">Angebote, Vorschläge und Offerten sind keine Verträge. Paper erkennt sie am Titel; du entscheidest.</p>
            ${group([row({ key: 'ct:offer', push: 'doc:d12', lead: mono('MV'), title: 'Offerte Hausrat Plus', sub: '<span>Muster Versicherung · Angebot oder Vorschlag (laut Titel)</span>', cls: 'cs-row--double' })])}` : ''}`;
        },
      };
    },
  };

  /* =====================================================================================================
     Detailseiten
     ===================================================================================================== */
  function walkPage(d) {
    const neu = inbox(), i = Math.max(0, neu.findIndex(x => x.id === d.id)), next = neu[i + 1];
    const facts = [d.amt != null ? { k: d.amtLabel || 'Betrag', v: chf(d.amt) } : null, d.due ? { k: 'Fällig', v: `<span class="cs-pp-date">${dmy(d.due)}</span>` } : null].filter(Boolean);
    return {
      title: d.t, bar: 'Eingang', h1: 'hero',
      html: `<div class="cs-pp-walk">
          <div class="cs-pp-walk__progress"><span>${i + 1} von ${neu.length}</span><span class="cs-pp-walk__track" aria-hidden="true"><i style="width:${((i + 1) / Math.max(1, neu.length)) * 100}%"></i></span></div>
          <a class="cs-pp-walk__sheet" href="#" data-action="toast" data-id="Seitenansicht: im Entwurf nicht ausgebaut" data-fk="walk:open">${sheet(d, 'xl')}${sr(`${esc(d.t)}, ${d.p} ${d.p === 1 ? 'Seite' : 'Seiten'} ansehen`)}</a>
          <p class="cs-pp-walk__meta">Inbox-Ordner · ${esc(d.inbox[0])}</p>
          <h1 class="cs-hero__title" tabindex="-1">${esc(d.t)}</h1>
          ${facts.length ? `<dl class="cs-pp-walk__facts">${facts.map(f => `<div><dt>${f.k}</dt><dd>${f.v}</dd></div>`).join('')}</dl>` : ''}
          <p class="cs-pp-walk__to"><span>Ablegen in</span>${stamp(esc(target(d)).replace(/ › /g, `${NB}›${NB}`), 'default')}</p>
          <div class="cs-pp-walk__more">
            <a class="cs-btn cs-btn--quiet" href="${hrefFor(`folder:${d.id}`)}" data-push="folder:${d.id}" data-fk="btn:otherfolder"><span>Anderer Ordner</span></a>
            ${btn('Öffnen', { kind: 'quiet', action: 'toast', id: 'Öffnen: im Entwurf nicht ausgebaut', fk: 'btn:open' })}
            ${next ? `<a class="cs-btn cs-btn--quiet cs-pp-walk__next" href="${hrefFor(`doc:${next.id}`)}" data-push="doc:${next.id}" data-fk="btn:next"><span>Weiter</span>${I('chevR')}</a>` : ''}
          </div>
        </div>
        <div class="cs-danger-zone cs-pp-delete"><button class="cs-btn cs-btn--quiet" type="button" data-action="doc-delete" data-id="${d.id}" data-fk="btn:doc-delete">${I('trash')}<span>Dokument löschen</span></button></div>`,
      footer: `<div class="cs-pp-footer2">${btn('Ablegen', { kind: 'primary', action: 'file-doc', id: d.id, icon: 'check', fk: 'btn:file-doc' })}${btn('Liegen lassen', { kind: 'secondary', action: 'pp-keep', id: d.id, fk: 'btn:keep' })}</div>`,
    };
  }
  function docPage(d) {
    const c = CONTRACTS.find(x => x.doc === d.id);
    const pages = Array.from({ length: Math.min(d.p, 3) }, (_, i) => `<span class="cs-pp-strip__page${i === 0 ? ' is-on' : ''}">${i === 0 ? sheetSvg(d, false) : sheetSvg({ ...d, ty: 'brief', s: 'AN', id: d.id + i }, false)}</span>`).join('');
    const paid = L.paid.has(d.id) || d.paid, due = d.due && !paid && d.amt != null;
    return {
      title: d.t, h1: 'bar', barActions: searchBtn.replace('href="#"', `href="${hrefFor(null, 'list')}"`),
      html: `<div class="cs-pp-dochead">${mono(d.s, 'cs-pp-mono--md')}<p><span class="cs-pp-dochead__from">${esc(sender(d.s).name)}</span><span>${esc(d.art || d.k)} · <span class="cs-pp-date">${dmy(d.d)}</span> · ${d.p}${NB}${d.p === 1 ? 'Seite' : 'Seiten'}</span></p></div>
        <div class="cs-pp-docview">
          <a class="cs-pp-docview__main" href="#" data-action="toast" data-id="Seitenansicht: im Entwurf nicht ausgebaut" data-fk="doc:view">${sheet(d, 'lg')}${sr(`${d.p} ${d.p === 1 ? 'Seite' : 'Seiten'} ansehen`)}</a>
          <div class="cs-pp-docview__side">${d.p > 1 ? `<span class="cs-pp-strip" aria-hidden="true">${pages}</span>` : ''}<span class="cs-pp-docview__size">${d.p}${NB}${d.p === 1 ? 'Seite' : 'Seiten'} · ${d.kb || 40 + (hash(d.id) % 90)}${NB}KB</span>
            ${due ? (pdays(d.due) < 0 ? stamp('Überfällig', 'negative') : stamp(`Fällig ${dmy(d.due)}`, 'warning')) : paid && d.due ? stamp('Bezahlt', 'positive') : ''}</div>
        </div>
        ${pens(kv([
          { k: 'Art', v: esc(d.art || d.k), action: 'pp-edit', id: 'Art' },
          { k: 'Titel', v: esc(d.t), action: 'pp-edit', id: 'Titel', stack: d.t.length > 24 },
          d.theme ? { k: 'Thema', v: esc(d.theme), action: 'pp-edit', id: 'Thema' } : null,
          { k: 'Absender', v: esc(sender(d.s).name), action: 'pp-edit', id: 'Absender', stack: sender(d.s).name.length > 24 },
          { k: 'Datum', v: `<span class="cs-pp-date">${dmy(d.d)}</span>`, action: 'pp-edit', id: 'Datum' },
          { k: 'Jahr', v: d.d.slice(0, 4), action: 'pp-edit', id: 'Jahr' },
          d.amt != null ? { k: 'Betrag', v: chf(d.amt), num: true, action: 'pp-edit', id: 'Betrag' } : null,
          d.amtIs ? { k: 'Betrag ist', v: esc(d.amtIs), action: 'pp-edit', id: 'Betrag ist' } : null,
          d.due ? { k: d.ty === 'ausweis' ? 'Gültig bis' : 'Fällig', v: `<span class="cs-pp-date">${dmy(d.due)}</span>`, action: 'pp-edit', id: 'Fällig' } : null,
        ]))}
        ${c && c.cancel ? `${section('Vertragsdaten', sideText('Von dir gesetzt'))}${kv([
          { k: 'Kündigen bis', v: `<span class="cs-pp-date ${pdays(c.cancel) <= 30 ? 'cs-tone-negative' : 'cs-tone-warning'}">${dmy(c.cancel)}</span>` },
          { k: 'Ende', v: `<span class="cs-pp-date">${dmy(c.end)}</span>` },
          d.id === 'p1' ? { k: 'Beginn', v: '<span class="cs-pp-date">01.04.2025</span>' } : null,
          d.id === 'p1' ? { k: 'Mindestlaufzeit', v: '2 Jahre' } : null,
          d.id === 'p1' ? { k: 'Verlängert sich um', v: '1 Jahr' } : null,
          { k: 'Kündigungsfrist', v: '3 Monate' },
        ])}` : ''}
        ${section('Ablage')}${kv([
          { k: 'Ordner', push: `folder:${d.id}`, v: esc(target(d)) },
          { k: 'Datei', v: `<span class="cs-pp-file">${esc(fileName(d))}</span>` },
          { k: 'Aufbewahrung', v: d.k === 'Vertrag' ? stamp('Für immer', 'default') : stamp('10 Jahre', 'default') },
        ])}
        <p class="cs-pp-note">${d.k === 'Vertrag' ? 'Verträge und Policen werden behalten; 10 Jahre nach dem Vertragsende dürfen sie weg (OR Art. 127).' : 'Belege bleiben 10 Jahre, danach schlägt Paper das Löschen vor.'}</p>
        <div class="cs-danger-zone cs-pp-delete"><button class="cs-btn cs-btn--quiet" type="button" data-action="doc-delete" data-id="${d.id}" data-fk="btn:doc-delete">${I('trash')}<span>Dokument löschen</span></button></div>`,
      footer: `<div class="cs-pp-toolbar">${btn('Fragen', { kind: 'secondary', action: 'tab-ask', icon: 'help', fk: 'btn:ask' })}${btn('Teilen', { kind: 'secondary', action: 'toast', id: 'Teilen: im Entwurf nicht ausgebaut', icon: 'share', fk: 'btn:share' })}${btn('In Drive', { kind: 'secondary', action: 'toast', id: 'In Drive: im Entwurf nicht ausgebaut', icon: 'arrowUpRight', fk: 'btn:drive' })}</div>`,
    };
  }
  /* Bisherige Detailseite (Dokumente aus Finance und Omni) */
  function legacyDoc(id) {
    const d = docById(id);
    const due = dueInfo(d);
    const paid = S.paid.has(d.id);
    const st = paid ? status('Bezahlt', 'positive', 'checkCircle') : S.planned.has(d.id) ? status('Zahlung vorgemerkt', 'accent', 'clock') : due ? status(due.text.replace(/^./, c => c.toUpperCase()), due.st === 'muted' ? 'muted' : due.st, due.icon) : isNewDoc(d) ? status('Neu', 'accent') : '';
    const canPay = d.amount < 0 && d.due;
    return {
      title: d.title, bar: 'Dokument', h1: 'hero',
      html: `<div class="cs-hero cs-hero--doc">${thumb(d, 'cs-thumb--lg')}<h1 class="cs-hero__title" tabindex="-1">${esc(d.title)}</h1><p class="cs-hero__sub">${esc(markName(d.from))} · ${d.pages}${NB}${d.pages === 1 ? 'Seite' : 'Seiten'}</p>${st}</div>
        ${kv([
          { k: 'Absender', v: esc(markName(d.from)), lead: mark(d.from, 'cs-mark--xs') },
          { k: 'Art', v: d.kind, lead: I(kindIcon(d.kind)) },
          { k: 'Eingang', v: short(d.date) },
          d.amount != null ? { k: 'Betrag', v: `${n2(d.amount, true)}${NNB}€`, num: true } : null,
          d.due ? { k: 'Fällig', v: short(d.due) } : null,
          { k: 'Ordner', v: esc(folderOf(d)) },
        ])}
        <ul class="cs-group cs-danger-zone" role="list"><li><button class="cs-row cs-row--nolead cs-row--danger" type="button" data-action="doc-delete" data-id="${d.id}" data-fk="btn:doc-delete">${I('trash')}<span>Dokument löschen</span></button></li></ul>`,
      footer: isNewDoc(d) ? btn(`Ablegen in ${esc(fileTarget(d).split(' › ').pop())}`, { kind: 'primary', action: 'file-doc', id: d.id, block: true, icon: 'folder', fk: 'btn:file-doc' }) : canPay ? (paid ? btn('Zahlung zurücknehmen', { kind: 'secondary', action: 'paid', id: d.id, block: true }) : btn('Als bezahlt markieren', { kind: 'ink', action: 'paid', id: d.id, block: true, icon: 'check' }))
        : btn('Teilen', { kind: 'primary', action: 'toast', id: 'Teilen: im Entwurf nicht ausgebaut', block: true, icon: 'share' }),
    };
  }
  const details = {
    doc(id) {
      if (isPaper() && BY[id]) { const d = BY[id]; return pNew(d) ? walkPage(d) : docPage(d); }
      return legacyDoc(id);
    },
    kind(id) {
      const l = pdocs().filter(d => d.k === id).sort((a, b) => b.d.localeCompare(a.d));
      return { title: id, count: l.length, h1: 'bar', html: `<div class="cs-listmeta">${l.length} Dokumente</div>${group(l.map(pdocRow), 'cs-pp-docgroup')}` };
    },
    folder(id) {
      const d = BY[id];
      const cur = d ? target(d) : '';
      return {
        title: 'Ordner', h1: 'bar',
        html: section(`Für ${esc(d ? d.t : '')}`) + group(FOLDERS.map(f => row({ key: `pickf:${f}`, action: 'pick-folder', id: `${id}|${f}`, attrs: `aria-pressed="${f === cur}"`, lead: I('folder', 'cs-i cs-row__icon'), liCls: 'cs-li--icon', title: esc(f).replace(/ › /g, `${NB}›${NB}`), trail: f === cur ? I('check', 'cs-i cs-tone-accent cs-i--check') : '<span></span>' }))),
      };
    },
  };

  /* ---------- Vorschläge: Ablage und Zahlung ---------- */
  const suggest = {
    sub: 'Ablage und Zahlung', intro: 'Erkannt aus deinen Dokumenten. Nichts ändert sich, bevor du übernimmst.',
    list: () => SUGGEST.filter(x => !S.applied.has(x.id) && !S.dismissed.has(x.id) && !L.gone.has(x.doc)).map(x => {
      const d = BY[x.doc];
      const pay = x.kind === 'pay';
      return { id: x.id, lead: sheet(d, 'xs'), title: esc(d.t), value: pay ? chf(d.amt) : '', from: esc(x.from),
        to: pay ? `${I('wallet', 'cs-i cs-i--inline')}Zahlung vormerken` : `${I('folder', 'cs-i cs-i--inline')}${esc(x.to)}`, why: x.why, unsure: x.unsure,
        src: { push: `doc:${d.id}`, icon: 'file', label: `${esc(sender(d.s).name)} · ${d.p}${NB}${d.p === 1 ? 'Seite' : 'Seiten'}` },
        consequential: pay,
        apply: () => { if (pay) L.planned.add(d.id); else L.folders[d.id] = x.to; S.applied.add(x.id); },
        undo: () => { S.applied.delete(x.id); if (pay) L.planned.delete(d.id); else delete L.folders[d.id]; },
        done: pay ? 'Zahlung vorgemerkt' : `Abgelegt in ${x.to}`,
        sheet: pay ? () => ({ title: 'Zahlung vormerken?', ok: 'Vormerken', busy: 'Wird vorgemerkt …', icon: 'check', money: true,
          rows: [{ k: 'Empfänger', v: esc(sender(d.s).name) }, { k: 'Fällig seit', v: dmy(d.due) }, { k: 'Konto', v: 'Privatkonto' }],
          fields: [{ id: 'amount', label: 'Betrag in CHF', value: n2(d.amt), inputmode: 'decimal' }],
          note: 'Die Zahlung geht erst raus, wenn du sie in der Bank freigibst.' }) : null,
        edit: pay ? null : () => go(`folder:${d.id}`, `btn:sg-edit:${x.id}`) };
    }),
  };

  /* ---------- Kontextmenü ---------- */
  const menus = {
    doc: id => {
      if (isPaper() && BY[id]) {
        const d = BY[id];
        return { label: d.t, groups: [[{ label: 'In Ordner legen', icon: 'folder', run: () => go(`folder:${d.id}`) }], [{ label: 'Löschen', icon: 'trash', danger: true, run: (key) => removeRow(key, () => L.gone.add(d.id), () => L.gone.delete(d.id), 'Dokument gelöscht') }]] };
      }
      const d = docById(id); if (!d) return null;
      const g1 = [{ label: 'In Ordner legen', icon: 'folder', run: () => go(`folder:${d.id}`) }];
      if (d.amount < 0 && d.due && !S.paid.has(d.id)) g1.unshift({ label: 'Als bezahlt markieren', icon: 'checkCircle', run: () => { S.paid.add(d.id); refreshTop(); toast('Als bezahlt markiert', { action: 'Widerrufen', onAction: () => { S.paid.delete(d.id); refreshTop(); } }); } });
      return { label: d.title, groups: [g1, [{ label: 'Löschen', icon: 'trash', danger: true, run: (key) => removeRow(key, () => S.gone.add(d.id), () => S.gone.delete(d.id), 'Dokument gelöscht') }]] };
    },
  };

  /* ---------- Aktionen (data-action) ---------- */
  const reFocus = fk => setTimeout(() => topPage()?.querySelector(`[data-fk="${CSS.escape(fk)}"]`)?.focus({ preventScroll: true }), 30);
  const actions = {
    'file-doc': (b, id) => (isPaper() && BY[id] ? filePaper(id) : fileLegacy(id)),
    'pp-file': (b, id) => {
      const d = BY[id], to = target(d);
      const li = b.closest('li');
      collapseLi(li, () => { L.filed.add(id); L.folders[id] = to; refreshTop(); updateTabbar(); });
      toast(`Abgelegt in ${to}`, { icon: 'folder', action: 'Widerrufen', onAction: () => { L.filed.delete(id); delete L.folders[id]; refreshTop(); updateTabbar(); reFocus(`btn:file:${id}`); } });
    },
    'pp-file-all': () => {
      const ids = inbox().map(d => d.id);
      ids.forEach(id => { L.filed.add(id); L.folders[id] = target(BY[id]); });
      refreshTop(); updateTabbar(); topPage()?.querySelector('h1')?.focus({ preventScroll: true });
      toast(`${ids.length} Dokumente abgelegt`, { icon: 'folder', action: 'Widerrufen', onAction: () => { ids.forEach(id => { L.filed.delete(id); delete L.folders[id]; }); refreshTop(); updateTabbar(); reFocus('btn:file-all'); } });
    },
    'pp-notice': (b) => { L.notice = !L.notice; const sec = b.closest('.cs-page'); refreshPage(sec); reFocus('notice:paper'); },
    'pp-keep': (b, id) => { back(); toast('Bleibt im Eingang'); },
    'pp-done': (b, id) => removeRow(`due:${id}`, () => L.done.add(id), () => L.done.delete(id), 'Als fertig markiert'),
    'pp-notme': (b, id) => removeRow(`due:${id}`, () => L.done.add(id), () => L.done.delete(id), 'Ausgeblendet'),
    'pp-display': (b, id) => {
      L.display = id;
      const g = b.closest('.cs-segment');
      g.querySelectorAll('button').forEach((x, i) => { x.setAttribute('aria-pressed', String(x === b)); if (x === b) g.style.setProperty('--i', i); });
      live(id === 'grid' ? 'Ablage als Blätter' : 'Ablage als Liste');
    },
    'pp-edit': (b, id) => toast(`${id} korrigieren: im Entwurf nicht ausgebaut`, { icon: 'info' }),
    'pp-view': (b, id) => {
      const v = VIEWS.find(x => x.id === id), st = filt('list');
      st.q = v.q; st.seg = 'docs';
      const sec = b.closest('.cs-page'); const inp = sec.querySelector('[data-search]'); if (inp) { inp.value = v.q; sec.querySelector('.cs-search__clear').hidden = false; }
      refreshPage(sec); reFocus(`view:${id}`);
    },
    'pp-facet': (b, id) => {
      const f = FACETS.find(x => x.id === id);
      const vals = [...new Set(pdocs().map(f.of).filter(Boolean))].sort((a, c) => (id === 'jahr' ? c.localeCompare(a) : a.localeCompare(c, 'de')));
      const cur = L.facets[id] || '';
      const opt = (v, label, n) => `<li><button class="cs-row cs-row--nolead" type="button" data-action="pp-facet-set" data-id="${esc(id)}|${esc(v)}" aria-pressed="${v === cur}" data-fk="facetopt:${esc(id)}:${esc(v)}"><span class="cs-row__body"><span class="cs-row__title">${esc(label)}</span></span><span class="cs-row__end"><span class="cs-row__meta">${n}</span></span>${v === cur ? I('check', 'cs-i cs-tone-accent cs-i--check') : '<span></span>'}</button></li>`;
      listSheet(f.label, `<ul class="cs-group" role="list">${opt('', 'Alle', pdocs().length)}${vals.map(v => opt(v, v, pdocs().filter(d => f.of(d) === v).length)).join('')}</ul>`, b);
    },
    'pp-facet-set': (b, id) => {
      const [f, v] = id.split('|');
      if (v) L.facets[f] = v; else delete L.facets[f];
      closeSheet();
      setTimeout(() => { const t = topPage(); if (t) { refreshPage(t); t.querySelector(`[data-fk="facet:${f}"]`)?.focus({ preventScroll: true }); } }, 40);
    },
    'tab-ask': () => { const a = appEl.querySelector('.cs-tabbar [data-tab="ask"], .cs-sidenav [data-tab="ask"]'); a?.click(); },
    paid: (b, id) => {
      const was = S.paid.has(id);
      setBusy(b, true);
      setTimeout(() => { was ? S.paid.delete(id) : S.paid.add(id); refreshPage(b.closest('.cs-page')); appEl.querySelector('.cs-page.is-top .cs-footer .cs-btn')?.focus({ preventScroll: true }); toast(was ? 'Zahlung zurückgenommen' : 'Als bezahlt markiert'); }, 600);
    },
    'doc-delete': (b, id) => (isPaper() && BY[id] ? removeFromDetail(() => L.gone.add(id), () => L.gone.delete(id), 'Dokument gelöscht') : removeFromDetail(() => S.gone.add(id), () => S.gone.delete(id), 'Dokument gelöscht')),
    'pick-folder': (b, id) => {
      const [did, f] = id.split('|');
      if (isPaper() && BY[did]) {
        const prev = L.folders[did];
        L.folders[did] = f;
        const sg = SUGGEST.find(x => x.doc === did && x.kind === 'file');
        const had = sg && S.applied.has(sg.id);
        if (sg) S.applied.add(sg.id);
        back();
        toast(`Ablage: ${f}`, { action: 'Widerrufen', onAction: () => { if (prev) L.folders[did] = prev; else delete L.folders[did]; if (sg && !had) S.applied.delete(sg.id); refreshTop(); } });
        setTimeout(() => refreshTop(), 420);
        return;
      }
      const prev = S.folders[did];
      S.folders[did] = f;
      back();
      toast(`Abgelegt in ${f}`, { action: 'Widerrufen', onAction: () => { if (prev) S.folders[did] = prev; else delete S.folders[did]; refreshTop(); } });
    },
    /* Mehr-Kachel „Verträge“ führt in Paper zur Vertragsliste; sonst wie bisher (Hinweis) */
    tile: (b, id) => {
      closeSheet();
      if (isPaper() && id === 'Verträge') { setTimeout(() => appEl.querySelector('.cs-tabbar [data-tab="due"], .cs-sidenav [data-tab="due"]')?.click(), 40); return; }
      toast(`${id}: im Entwurf nicht ausgebaut`, { icon: 'info' });
    },
  };

  return {
    /* Wie die echte App: Start, Ablage, Scannen, Fragen, Mehr. Verträge (Route „due“) liegt im Mehr-Sheet; auf dem
       Telefon steht der Tab nicht in der Leiste (paper.css), am Desktop in der Seitenleiste. */
    tabs: [
      { id: 'home', label: 'Start', icon: 'inbox', badge: () => inbox().length },
      { id: 'list', label: 'Ablage', icon: 'grid' },
      { id: 'scan', label: 'Scannen', icon: 'scan' },
      { id: 'ask', label: 'Fragen', icon: 'help' },
      { id: 'due', label: 'Verträge', icon: 'fileCheck' },
    ],
    more: [
      { icon: 'wallet', label: 'Wallet', data: 1 }, { icon: 'folder', label: 'Mappen', data: 7 },
      { icon: 'building', label: 'Absender', data: 6 }, { icon: 'bike', label: 'Dinge', data: 3 },
      { icon: 'fileCheck', label: 'Verträge', data: 4, badge: () => contracts().filter(c => c.st === 'missing').length }, { icon: 'clock', label: 'Aufbewahrung', data: 2 },
      { icon: 'archive', label: 'Veraltet', data: 8 }, { icon: 'tag', label: 'Typen', data: 5 },
    ],
    /* Unter den Kacheln wie in der echten App: Personen, Bereiche (mit Zählern) und die Darstellung der Ablage */
    moreExtra: () => {
      const n = f => pdocs().filter(f).length;
      const people = [['Ich', '#c2410c'], ['Leo', '#1d4ed8'], ['Mia', '#047857']];
      const areas = [['wallet', 'Geld & Verträge', d => ['Rechnung', 'Vertrag', 'Bank', 'Steuern', 'Angebot, Bestellung'].includes(d.k)], ['house', 'Zuhause', d => d.theme === 'Zuhause' || d.k === 'Brief'],
        ['users', 'Familie', d => d.k === 'Familie'], ['landmark', 'Amtliches', d => d.k === 'Amtlich'], ['briefcase', 'Arbeit', d => d.k === 'Diplom, Lebenslauf'], ['plane', 'Reisen & Pläne', d => d.k === 'Ticket']];
      const pr = ([who, c]) => row({ key: `more:who:${who}`, action: 'tile', id: who, lead: `<span class="cs-pp-mono cs-pp-mono--round" style="--cs-pp-c:${c}" aria-hidden="true">${who[0]}</span>`, title: who, value: `${n(d => d.who === who)}`, tone: 'cs-muted', trail: '<span></span>' });
      const ar = ([ic, label, f]) => row({ key: `more:area:${label}`, action: 'tile', id: label, lead: I(ic, 'cs-i cs-row__icon'), liCls: 'cs-li--icon', title: esc(label), value: `${n(f)}`, tone: 'cs-muted', trail: '<span></span>' });
      return `${section('Personen')}${group(people.map(pr))}${section('Bereiche')}${group(areas.map(ar))}
        ${section('Darstellung')}<div class="cs-pp-display">${segment([{ id: 'list', label: 'Liste' }, { id: 'grid', label: 'Blätter' }], L.display || 'list', 'Darstellung der Ablage').replaceAll('data-action="seg"', 'data-action="pp-display"')}</div>`;
    },
    /* Routen; doc ist auch aus Finance und Omni erreichbar (apps) */
    routes: {
      doc: { apps: ['paper', 'finance', 'omni'], exists: id => !!(BY[id] || docById(id)) },
      kind: id => DOCS.some(d => d.k === id),
      folder: id => !!(BY[id] || docById(id)),
    },
    /* Runde 9 Phase C: Knopf neben der schwebenden Leiste (D Glas-Suche, E FAB „Scannen“ statt Scannen-Tab) */
    bar: { search: { icon: 'search', label: 'Ablage durchsuchen', tab: 'list' }, fab: { icon: 'scan', label: 'Scannen', tab: 'scan' } },
    roots, details, suggest, menus, actions,
    /* Für andere Apps und das Kit (D.docs, unverändert) */
    api: { docs, isNewDoc, docById, markName, kindIcon, dueInfo, thumb, docRow, folderOf, fileTarget },
  };
};
