/* cs · App Omni: Tabs, Seiten, Detailseiten, Vorschläge, Kontextmenü, Wischen und Aktionen.
   Wird vor app.js geladen und meldet sich bei der Shell an. Diese Datei ist allein bearbeitbar: alles Gemeinsame
   (Zeile, Gruppe, Knöpfe, Navigation, Toast, Sheets) kommt über cs aus app.js (Liste dort, Abschnitt „App-Schnittstelle“).
   Eigene Gestaltung in apps/omni.css (Ebene cs.app.omni), Selektoren unter [data-cs-app="omni"].

   Runde 9 Phase B: Omni bleibt das dichte Tages-Cockpit von heute. Gleiche Tabs (Heute, Inbox, Aufgaben, Fokus, Agents),
   gleiche Panels in gleicher Reihenfolge, gleiche Wörter. Neu sind nur Grund, Masse, Typo-Skala und Farbe:
   neutraler Grund, Amber nur als Akzent, KI nur als Text („Vorschlag“, „von Planner“), kein Funkeln.
   App-eigene Bausteine (Klassen om-*): Panel, Zeitachse, Wochenleiste, Entscheiden-Karte, Lauf-Zeile, Fokus-Ring.
   Demo-Daten erfunden (Orte Talbach und Seewil statt echter Orte), Stand Samstag, 5. Dezember 2026.
   Runde 9 Korrektur: Kennung nach Typ statt grauer Monogramme, Agentenfarben, App-Icons im Run, „…“ an jeder Aufgabe,
   Inbox-Filter als Text-Reiter, „Als Nächstes“ fest über der Aktionsleiste, Zähler aus derselben Menge, KI-Ort als
   Agent-Karte (cs.kiPlace), Fixtures näher am Vorher (Der Tag, Seewil-Marke N, Contracts ohne nächsten Run). */
(self.CsAppDefs ||= {}).omni = (cs) => {
  const { D, S, I, NB, NNB, esc, row, group, section, sideText, chips, segment, btn, initials, chev, sr, hrefFor, filt, toast, refreshTop, updateTabbar, removeRow, flip, topPage, appEl, kv, stats, back } = cs;

  /* ---------- Eigene Glyphen (Lucide-Stil, gleiche Strichstärke wie icons.js) ---------- */
  if (typeof ICONS === 'object') Object.assign(ICONS, {
    omTrain: '<path d="M8 3.1V7a4 4 0 0 0 8 0V3.1"/><path d="m9 15-1-1"/><path d="m15 15 1-1"/><path d="M9 19c-2.8 0-5-2.2-5-5v-4a8 8 0 0 1 16 0v4c0 2.8-2.2 5-5 5Z"/><path d="m8 19-2 3"/><path d="m16 19 2 3"/>',
    omCloud: '<path d="M17.5 19H9a7 7 0 1 1 6.71-9h1.79a4.5 4.5 0 1 1 0 9Z"/>',
    omRain: '<path d="M4 14.9A7 7 0 1 1 15.71 8h1.79a4.5 4.5 0 0 1 2.5 8.24"/><path d="M16 14v6"/><path d="M8 14v6"/><path d="M12 16v6"/>',
    omChat: '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>',
    omBot: '<path d="M12 8V4H8"/><rect width="16" height="12" x="4" y="8" rx="2"/><path d="M2 14h2"/><path d="M20 14h2"/><path d="M15 13v2"/><path d="M9 13v2"/>',
    omPause: '<rect x="14" y="4" width="4" height="16" rx="1"/><rect x="6" y="4" width="4" height="16" rx="1"/>',
    omSwap: '<path d="m16 3 4 4-4 4"/><path d="M20 7H4"/><path d="m8 21-4-4 4-4"/><path d="M4 17h16"/>',
    omMore: '<circle cx="12" cy="12" r="1.6"/><circle cx="5" cy="12" r="1.6"/><circle cx="19" cy="12" r="1.6"/>',
    omNote: '<path d="M16 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V8Z"/><path d="M15 3v4a2 2 0 0 0 2 2h4"/>',
  });

  /* ---------- Zustand (nur Omni) ---------- */
  S.omDone ||= new Set(['m3', 'c8']); /* erledigte Inbox-Karten */
  S.omAdded ||= new Set();             /* aus einer Karte hinzugefügte Vorschläge */
  S.omPick ||= new Set(['w1', 'w2']);  /* Deine nächste Woche: gewählt */
  S.omSub ||= new Set(['s1']);         /* Für dich übrig: erledigt */
  S.omHint ||= new Set();              /* entfernte Hinweise */
  S.omDec ||= 0;                       /* Entscheiden: aktuelle Karte */

  const U = (v, unit) => `<span class="cs-num">${v}</span><span class="cs-unit">${NNB}${unit}</span>`;
  const LIEG = 'Liegenschafts\u00ADunterhalts\u00ADkosten';
  const usd = v => U(v.toFixed(2), 'USD');
  const chf = v => U(v.replace(/'/g, '’'), 'CHF');

  /* ---------- Daten (erfunden; Aufbau und Wörter wie das heutige Omni) ---------- */
  const WHO = { M: { k: 'M', name: 'Mia', data: 2 }, S: { k: 'N', name: 'Seewil', data: 5 } };
  const WEEK = [
    { wd: 'Mo', d: 30, who: 'M', focus: true }, { wd: 'Di', d: 1, who: 'home' }, { wd: 'Mi', d: 2, who: 'M' },
    { wd: 'Do', d: 3, who: 'home', due: true }, { wd: 'Fr', d: 4, who: 'M' }, { wd: 'Sa', d: 5, who: 'S', today: true, due: true }, { wd: 'So', d: 6, who: 'M', focus: true },
  ];
  const WEATHER = [
    { place: 'Talbach', who: 'M', icon: 'omRain', t: 7, text: 'Regen', range: `11°${NB}/${NB}3°`, extra: `Regen 60${NNB}%`, days: [{ d: 'So', i: 'omCloud', t: '10°', here: true }, { d: 'Mo', i: 'omRain', t: '9°', here: true }, { d: 'Di', i: 'omCloud', t: '8°' }, { d: 'Mi', t: '–' }] },
    { place: 'Seewil', who: 'S', icon: 'omCloud', t: 5, text: 'Bedeckt', range: `9°${NB}/${NB}1°`, here: true, days: [{ d: 'So', t: '–' }, { d: 'Mo', t: '–' }, { d: 'Di', t: '–', here: true }, { d: 'Mi', t: '–' }] },
  ];
  const FACTS = [
    { id: 'f1', icon: 'omTrain', title: 'IR 15 nach Seewil', sub: 'ab Talbach · <span class="cs-tone-negative">fällt aus</span>', push: 'card:b1' },
    { id: 'f2', icon: 'calendar', title: 'Geburtstag Grossmutter', sub: 'Ganztägig' },
    { id: 'f3', icon: 'clock', title: 'Steuererklärung 2025 einreichen', sub: 'Fällig seit gestern', tab: 'fokus' },
    { id: 'f4', icon: 'clock', title: 'Autoservice-Termin vereinbaren', sub: `Fällig seit Mo${NB}30.${NB}Nov.`, tab: 'fokus' },
  ];
  const FACTS_TOMORROW = [
    { id: 'f5', icon: 'calendar', title: 'Teamsitzung Quartalsplanung und Budgetüberarbeitung', sub: 'Ganztägig' },
    { id: 'f6', icon: 'calendar', title: 'Schwimmkurs', sub: 'Ganztägig' },
  ];
  const HOUSE = [
    { id: 'h1', title: 'Kühlschrank abtauen und Gefrierfach ausräumen', sub: '45 Min · seit drei Wochen fällig', when: 'Heute', tone: 'warning', isNew: true },
    { id: 'h2', title: 'Geschenk für Kindergeburtstag besorgen', sub: 'von Martin · Frist Samstag', when: 'Diese Woche' },
    { id: 'h3', title: 'Fenster putzen', sub: 'Saison Frühling', when: 'Passt' },
  ];
  const DAY = [
    { at: '09:30', now: true },
    { at: '13:00', to: '15:30', free: '2 Std 30 Min frei' },
    { at: '19:30', to: '21:00', free: '1 Std 30 Min frei' },
  ];
  /* Inbox: Mails, Karten der Agents, Bahn und Routinen in einer Liste (Reihenfolge wie heute) */
  const INBOX = [
    { id: 'b1', kind: 'Bahn', from: 'Fahrplan', time: '09:27', title: `IR 15: Talbach → Seewil`, sum: 'Fällt aus', lead: 'train', tone: 'negative', text: 'Der IR 15 ab Talbach um 09:42 fällt aus. Die nächste Verbindung fährt um 09:57 ab Gleis 3 und ist um 10:51 in Seewil.', acts: ['Verstanden'] },
    { id: 'm2', kind: 'Mail', from: 'Schulleitung Primarschule Weiher', ini: 'SP', time: '09:18', title: 'Einladung zum Elternabend der Primarschule Weiher', sum: 'Liebe Eltern, wir laden Sie herzlich zum Elternabend am Donnerstag ein.', tags: ['2 Vorschläge', 'Samstag'], decide: true,
      props: [{ id: 'a1', title: 'Elternabend Primarschule Weiher', sub: `Termin · Do${NB}10.${NB}Dez. · 19:30–21:00`, icon: 'calendarPlus', done: 'Termin eingetragen' }, { id: 'a2', title: 'Anmeldung Mittagstisch', sub: 'Aufgabe · fällig am Samstag', icon: 'listChecks', done: 'Aufgabe angelegt' }],
      body: ['Liebe Eltern, wir laden Sie herzlich zum Elternabend der Klasse 3b am Donnerstag, 10. Dezember, um 19:30 Uhr in die Aula ein.', 'Bitte melden Sie Ihr Kind bis Samstag für den Mittagstisch im neuen Jahr an. Das Formular liegt bei.', 'Freundliche Grüsse, die Schulleitung'] },
    { id: 'c1', kind: 'Vorschlag', from: 'von Planner', agent: 'P', time: '06:30', title: 'Kaminfeger-Termin auf Freitag verschieben', sum: 'Dienstag kollidiert mit dem Schulweg; Freitag 07:45 ist frei.', tags: ['1 Vorschlag', 'Morgen'], decide: true, sugg: true },
    { id: 'c2', kind: 'Frage', from: 'von Planner', agent: 'P', time: '06:30', title: 'Wo war die letzte Heizungswartung?', sum: 'Für die Offerte braucht die neue Firma den letzten Wartungsbericht.', decide: true },
    { id: 'c3', kind: 'Wochenplan', from: 'von Planner', agent: 'P', time: '06:30', title: 'Wochenplan: Velo-Service, Steuererklärung und Elternabend', sum: 'Ein Vorschlag für die kommende Woche: vier Blöcke, zwei davon am Abend.', decide: true },
    { id: 'c4', kind: 'Hinweis', from: 'von Contracts', agent: 'C', time: '06:30', title: `Hausratversicherung: Prämie steigt um 14${NNB}%`, sum: 'Die Muster Versicherung erhöht die Jahresprämie von 486.20 auf 554.30 CHF.', decide: true },
    { id: 'c5', kind: 'Bericht', from: 'von Planner', agent: 'P', time: '06:30', title: 'Woche vorbereitet: Steuererklärung, Autoservice, Velo', sum: 'Drei kleine Schritte und der Wochenplan.', tags: ['Paper'], decide: true },
    { id: 'c6', kind: 'Vorschlag', from: 'von Planner', agent: 'P', time: '06:30', title: 'Weihnachtsgeschenke planen', sum: 'Noch vier Wochen.', tags: ['1 Vorschlag'], decide: true, sugg: true },
    { id: 'c7', kind: 'Vorschlag', from: 'von Planner', agent: 'P', time: '06:30', title: 'Winter vorbereiten', sum: 'Der erste Frost ist angesagt.', tags: ['2 Vorschläge'], decide: true, sugg: true },
    { id: 'm1', kind: 'Mail', from: 'Stadtwerke Talbach', ini: 'ST', time: '04:30', title: 'Ihre Rechnung Nr. 2026-004711-0815 ist bereit', sum: 'Betrag CHF 1’284.50, zahlbar bis zum 15. Dezember.', body: ['Guten Tag, Ihre Jahresrechnung für Strom und Wasser steht im Kundenportal bereit.', 'Betrag: CHF 1’284.50, zahlbar bis zum 15. Dezember 2026.', 'Freundliche Grüsse, Ihre Stadtwerke Talbach'] },
    { id: 'r1', kind: 'Hinweis', from: 'Routine', time: '03:30', title: 'Altpapiersammlung: Bündel vor die Tür', sum: 'Am Montag ab 7 Uhr, Karton separat.', lead: 'bell', acts: ['Verstanden'] },
    { id: 'm3', kind: 'Mail', from: 'Hauswart Brunner', ini: 'HB', time: 'Gestern', title: 'Heizungsablesung am Dienstag', sum: 'Bitte Zugang zum Keller zwischen 8 und 10 Uhr.', body: ['Guten Tag, am Dienstag lesen wir zwischen 8 und 10 Uhr die Heizkostenverteiler ab.', 'Bitte sorgen Sie für Zugang zum Keller.', 'Gruss, Hauswart Brunner'] },
    { id: 'c8', kind: 'Vorschlag', from: 'von Planner', agent: 'P', time: 'Gestern', title: 'Velo-Service anmelden', sum: 'Angenommen: Aufgabe für Samstag angelegt.' },
  ];
  const AGENTS = {
    P: { id: 'planner', name: 'Planner', care: 'Deine Woche und ihre ersten kleinen Schritte', next: 'Di 09:30', nextLong: 'Dienstag 09:30', nextSub: 'in 5 Tagen', rhythm: 'Jeden Sonntag um 17:00' },
    C: { id: 'contracts', name: 'Contracts', care: 'Verträge, Fristen und Prämienerhöhungen im Blick', next: 'Pausiert', nextSub: 'kein nächster Run', nextLong: 'Pausiert, kein nächster Run', rhythm: 'Jeden Montag um 06:30' },
    L: { id: 'claude', name: 'Claude', care: 'Was du in Claude mit Omni erledigst', next: 'Di', nextSub: '', nextLong: 'Wenn du fragst', rhythm: 'Wenn du in Claude fragst' },
  };
  const RUNS = [
    { id: 'r1', agent: 'P', state: 'ok', title: 'Woche vorbereitet: Steuererklärung, Autoservice, Velo', when: `Di${NB}1.${NB}Dez. 09:30`, dur: '2:23', cost: 0.74, changes: 3, cards: 4 },
    { id: 'r2', agent: 'C', state: 'ok', title: 'Prämien geprüft: Hausrat, Velo, Haftpflicht', when: `Mo${NB}30.${NB}Nov. 06:30`, dur: '1:05', cost: 0.31, changes: 0, cards: 1 },
    { id: 'r3', agent: 'P', state: 'fail', title: 'Fehlgeschlagen: Vault nicht gefunden', when: `Di${NB}24.${NB}Nov. 09:30`, dur: '0:12', cost: 0.02, changes: 0, cards: 0, manual: true },
    { id: 'r4', agent: 'L', state: 'ok', title: 'Run von Claude', when: `Di${NB}1.${NB}Dez. 21:10`, dur: '0:48', cost: 0.18, changes: 2, cards: 0 },
  ];
  const HINTS = [
    { id: 'n1', text: 'Diese Woche keine Termine vor 10 Uhr, Mia ist bei mir.', sub: `Planner · bis Mi${NB}9.${NB}Dez.` },
    { id: 'n2', text: 'Die Belege liegen alle in Paper unter Steuern 2025.', sub: 'Alle Agents und Claude · bis auf Weiteres' },
  ];
  /* Aufgaben: Fokus, Diese Woche, Jederzeit, Lange offen (Abschnitte wie heute) */
  const TASKS = [
    { id: 't1', title: `Steuererklärung 2025 einreichen (${LIEG} belegen)`, when: 'fokus', n: 1, ring: [0, 1], next: 'Belege aus Paper exportieren und dem Formular beilegen.', due: 'Gestern', tone: 'negative', status: 'fällig seit gestern' },
    { id: 't2', title: 'Autoservice-Termin vereinbaren', when: 'fokus', n: 2, ring: [0, 0], ready: 'Werkstatt anrufen', next: 'Werkstatt anrufen', due: 'Heute', dueSub: '10:30', status: 'fällig heute' },
    { id: 't3', title: 'Offerte für die Dachrinne einholen', when: 'fokus', n: 3, ring: [0, 0], status: '' },
    { id: 't4', title: 'Velo-Service anmelden', when: 'woche', date: 'Samstag', list: 'Haushalt und Liegenschaftsverwaltung' },
    { id: 't5', title: 'Rasen mähen', when: 'jederzeit', date: 'Dienstag', repeat: 'alle 14 Tage', list: 'Haushalt und Liegenschaftsverwaltung' },
    { id: 't6', title: 'Stromanbieter wechseln', when: 'jederzeit', date: `Do${NB}10.${NB}Dez.`, list: 'Haushalt und Liegenschaftsverwaltung' },
    { id: 't7', title: 'Antwort von der Verwaltung abwarten', when: 'jederzeit', list: 'Arbeit', wait: `Wartet auf Antwort, gesendet am So${NB}29.${NB}Nov.` },
    { id: 't8', title: 'Fotobuch vom Sommer gestalten', when: 'lange', since: `offen seit Fr${NB}26.${NB}Juni` },
    { id: 't10', title: 'Keller entrümpeln und Sperrgut anmelden', when: 'lange', since: `offen seit Do${NB}7.${NB}Mai` },
    { id: 't9', title: 'Winterreifen montieren', when: 'woche', list: 'Erledigt gestern' },
  ];
  const NEXTWEEK = [
    { id: 'w1', title: 'Stromanbieter wechseln', sub: 'Vorschlag: Drei Offerten vergleichen' },
    { id: 'w2', title: 'Weihnachtsgeschenke planen', sub: 'Vorschlag: Geschenkliste für die Familie schreiben' },
    { id: 'w3', title: 'Winter vorbereiten', sub: 'Heizung entlüften · Gartenschlauch versorgen' },
  ];
  const REVIEW = [`Steuererklärung 2025 einreichen (${LIEG} belegen)`, 'Autoservice-Termin vereinbaren', 'Offerte für die Dachrinne einholen'];

  /* ---------- Daten-Helfer ---------- */
  const inbox = () => INBOX.filter(x => !S.gone.has(x.id));
  const open = () => inbox().filter(x => !S.omDone.has(x.id));
  const isMail = x => x.kind === 'Mail';
  const isKi = x => !!x.agent;
  const item = id => INBOX.find(x => x.id === id);
  const decideList = () => open().filter(x => x.decide);
  const tasks = () => TASKS.concat(S.extraTasks).filter(t => !S.taskGone.has(t.id));
  const openTasks = () => tasks().filter(t => !S.done.has(t.id));
  const unreadCount = () => open().filter(x => !S.read.has(x.id)).length - 2; /* Bahn und Routine zählen nicht als neu */
  const sugg = () => open().filter(x => x.sugg);
  const suggestList = () => sugg().filter(x => !S.applied.has(x.id) && !S.dismissed.has(x.id));

  /* ---------- Bausteine: Kennungen ---------- */
  /* Runde 9 Korrektur (VN 14): Kennung nach Typ, wie im heutigen Omni. Absender = Initialen (rund);
     Karten der Agents und Bahn = Typ-Glyphe in Typ-Farbe ohne Kachel (Vorschlag ⇆ und Frage ? im Omni-Ton, Wochenplan und
     Bericht in Tinte, Hinweis grau); Agent selbst = Monogramm in Agentenfarbe (Planner Tinte, Contracts grün wie heute, Claude schiefergrau). */
  const AGENT_C = { P: ['var(--cs-color-text-default)', 'var(--cs-color-bg-surface)'], C: ['var(--cs-color-data-2)', 'var(--cs-color-data-2-on)'], L: ['var(--cs-color-data-8)', 'var(--cs-color-data-8-on)'] };
  const agentMark = k => `<span class="om-agent" style="--c:${AGENT_C[k][0]};--on:${AGENT_C[k][1]}" aria-hidden="true">${k === 'L' ? 'Cl' : k}</span>`;
  const glyphMark = (ic, tone = '') => `<span class="om-glyph${tone ? ` om-glyph--${tone}` : ''}" aria-hidden="true">${I(ic)}</span>`;
  const TYPE = { Vorschlag: ['omSwap', 'accent'], Frage: ['help', 'accent'], Wochenplan: ['calendar', 'ink'], Bericht: ['fileCheck', 'ink'], Hinweis: ['info', ''], Bahn: ['omTrain', 'accent'] };
  const typeMark = x => x.lead === 'bell' ? glyphMark('bell') : glyphMark(...(TYPE[x.kind] || ['info', '']));
  const leadOf = x => x.ini ? initials(x.ini) : typeMark(x);
  /* App-Icon (Run „Gelesen“): Logo der App in ihrer Kernfarbe, wie heute */
  const appMark = id => { const a = (self.CsBrand?.APPS || []).find(b => b.id === id); return a ? `<span class="om-app" style="--c:${a.seed};--on:${a.hand?.on || '#fff'}" aria-hidden="true"><svg viewBox="0 0 24 24">${a.glyph}</svg></span>` : ''; };
  const whoDot = (k, cls = '') => k === 'home'
    ? `<span class="om-who om-who--home ${cls}" aria-hidden="true">${I('house')}</span>`
    : `<span class="om-who ${cls}" style="--c:var(--cs-color-data-${WHO[k].data});--on:var(--cs-color-data-${WHO[k].data}-on)" aria-hidden="true">${WHO[k].k}</span>`;
  /* Fortschrittsring 40: Spur neutral, Bogen in Akzentfarbe, Zahl in der Mitte */
  const ring = ([a, b], label) => {
    const p = b ? a / b : 0, C = 2 * Math.PI * 17;
    return `<span class="om-ring" role="img" aria-label="${label || (b ? `${a} von ${b} Unteraufgaben` : 'Noch kein Schritt erledigt')}"><svg viewBox="0 0 40 40" aria-hidden="true"><circle class="om-ring__track" cx="20" cy="20" r="17"/>${p > 0 ? `<circle class="om-ring__bar" cx="20" cy="20" r="17" stroke-dasharray="${(p * C).toFixed(1)} ${C.toFixed(1)}"/>` : ''}</svg><span class="om-ring__n" aria-hidden="true">${b ? `${a}/${b}` : '–'}</span></span>`;
  };

  /* ---------- Baustein Panel ---------- */
  /* Kopf im Panel: Titel 22, Unterzeile 14 grau, rechts ein Link oder Knopf. Inhalt randlos darunter. */
  function panel(id, title, { sub = '', link = '', body = '', cls = '' } = {}) {
    return `<section class="om-pn ${cls}" aria-labelledby="om-${id}"><div class="om-pn__h"><span class="om-pn__tt"><h2 class="om-pn__t" id="om-${id}">${title}</h2>${sub ? `<span class="om-pn__sub">${sub}</span>` : ''}</span>${link ? `<span class="om-pn__link">${link}</span>` : ''}</div>${body}</section>`;
  }
  const pnLink = (label, { push, tab, srl = '' }) => `<a class="om-pn__a" href="${push ? hrefFor(push) : hrefFor(null, tab)}" ${push ? `data-push="${push}"` : `data-tab="${tab}"`} data-fk="pn:${push || tab}">${label}${srl ? sr(' ' + srl) : ''}${I('chevR', 'cs-i om-pn__chev')}</a>`;
  const plist = items => group(items, 'om-list');

  /* ---------- Baustein Zeitachse ---------- */
  function timeline(entries, { allDay = [], now = '09:30' } = {}) {
    const rows = [
      ...allDay.map(a => `<li class="om-tl__r om-tl__r--all"><span class="om-tl__at">Ganztägig</span><span class="om-tl__rail" aria-hidden="true"></span><span class="om-tl__what">${esc(a)}</span><span class="om-tl__to"></span></li>`),
      ...entries.map(e => e.now
        ? `<li class="om-tl__r om-tl__r--now"><span class="om-tl__at cs-num">${e.at}</span><span class="om-tl__rail" aria-hidden="true"></span><span class="om-tl__what">Jetzt</span><span class="om-tl__to"></span></li>`
        : `<li class="om-tl__r${e.free ? ' om-tl__r--free' : ''}"><span class="om-tl__at cs-num">${e.at}</span><span class="om-tl__rail" aria-hidden="true"></span><span class="om-tl__what">${esc(e.free || e.title)}</span><span class="om-tl__to cs-num">bis ${e.to}</span></li>`),
    ];
    return `<ol class="om-tl" role="list" aria-label="Tagesablauf, jetzt ${now}">${rows.join('')}</ol>`;
  }

  /* ---------- Baustein Wochenleiste ---------- */
  function weekbar() {
    const cell = (w, i) => `<li class="om-wk__d${w.today ? ' is-today' : ''}${i < WEEK.findIndex(x => x.today) ? ' is-past' : ''}"${w.today ? ' aria-current="date"' : ''}>
        <span class="om-wk__wd">${w.wd}</span><span class="om-wk__n cs-num">${w.d}</span>${whoDot(w.who)}
        <span class="om-wk__marks" aria-hidden="true">${w.focus ? '<i class="om-mk om-mk--focus"></i>' : ''}${w.due ? '<i class="om-mk om-mk--due"></i>' : ''}</span>
        ${sr(`${w.wd === 'Sa' ? 'Samstag' : ''} ${w.who === 'home' ? 'Zuhause' : WHO[w.who].name}${w.focus ? ', Fokus-Schritt' : ''}${w.due ? ', fällig' : ''}`)}</li>`;
    return `<ol class="om-wk" role="list" aria-label="Woche 49">${WEEK.map(cell).join('')}</ol>
      <p class="om-legend"><span>${whoDot('M')}Mia</span><span>${whoDot('S')}Seewil</span><span>${whoDot('home')}Zuhause</span><span><i class="om-mk om-mk--focus" aria-hidden="true"></i>Fokus-Schritt</span><span><i class="om-mk om-mk--due" aria-hidden="true"></i>Fällig</span></p>`;
  }

  /* ---------- Baustein Lauf-Zeile ---------- */
  function runRow(r) {
    const st = { ok: ['check', 'Erfolgreich', 'om-run__st--ok'], fail: ['alert', 'Fehlgeschlagen', 'om-run__st--fail'], pause: ['omPause', 'Pausiert', ''] }[r.state];
    const when = r.when.replace(/^[A-Z][a-z]\u00A0/, '');
    const sub = r.state === 'fail' ? `${when} · von Hand` : `${when} · ${r.dur}${NB}Min`;
    return row({ key: `run:${r.id}`, push: `run:${r.id}`, lead: `<span class="om-run__st ${st[2]}">${I(st[0])}${sr(st[1] + ': ')}</span>`, title: esc(r.title), wrap: true, sub: `<span class="cs-num">${sub}</span>`, value: usd(r.cost), cls: 'cs-row--double om-run' });
  }

  /* ---------- Zeilen ---------- */
  function inboxRow(x) {
    const done = S.omDone.has(x.id);
    const unread = !done && !S.read.has(x.id) && x.kind !== 'Bahn' && x.from !== 'Routine';
    const route = isMail(x) ? `mail:${x.id}` : `card:${x.id}`;
    const tags = x.tags && !done ? `<span class="om-tags">${x.tags.map(esc).join(' · ')}</span>` : '';
    return `<li data-id="ir:${x.id}"><a class="cs-row cs-row--double om-ir${unread ? ' cs-row--unread' : ''}" href="${hrefFor(route)}" data-push="${route}" data-fk="ir:${x.id}"${isMail(x) ? ` data-menu="mail:${x.id}" aria-keyshortcuts="Shift+F10"` : ''}>
      <span class="cs-row__lead">${leadOf(x)}</span>
      <span class="cs-row__body"><span class="om-ir__k"><span><b>${x.kind}</b> · ${esc(x.from)}</span><span class="om-ir__time cs-num">${x.time}</span></span>
        <span class="cs-row__title cs-row__title--wrap">${unread ? cs.dot() : ''}${esc(x.title)}</span>
        <span class="cs-row__snippet${x.tone === 'negative' ? ' cs-tone-negative' : ''}">${esc(x.sum)}</span>${tags}</span>
      <span></span>${chev()}</a></li>`;
  }
  /* Aufgabe mit Wischen (rechts erledigt, links Morgen und Löschen); Kontextmenü als zweiter Weg */
  function taskRow(t) {
    const on = S.done.has(t.id);
    const acts = `<span class="cs-swipe__done" aria-hidden="true">${I('check')}<span>${on ? 'Offen' : 'Erledigt'}</span></span><span class="cs-swipe__acts" aria-hidden="true"><button type="button" tabindex="-1" class="cs-swipe__btn cs-swipe__btn--later" data-action="task-later" data-id="${t.id}">${I('sunrise')}<span>Morgen</span></button><button type="button" tabindex="-1" class="cs-swipe__btn cs-swipe__btn--delete" data-action="task-delete" data-id="${t.id}">${I('trash')}<span>Löschen</span></button></span>`;
    const meta = [t.date ? `${I('calendar', 'cs-i cs-i--inline')}<span>${S.later.has(t.id) ? 'Morgen' : t.date}</span>` : '', t.repeat ? `${I('repeat', 'cs-i cs-i--inline')}<span>${t.repeat}</span>` : ''].filter(Boolean).join('');
    const sub = `${meta ? `<span class="om-meta">${meta}</span>` : ''}${t.list ? `<span class="om-meta">${esc(t.list)}</span>` : ''}${t.wait ? `<span class="om-wait">${I('mail', 'cs-i cs-i--inline')}<span>${t.wait}</span></span>` : ''}`;
    return row({ key: `task:${t.id}`, action: 'task', id: t.id, menu: `task:${t.id}`, liCls: 'cs-li--swipe om-li--more', after: acts + moreBtn(t), attrs: `role="checkbox" aria-checked="${on}"`, lead: `<span class="cs-check">${I('check')}</span>`,
      title: esc(t.title), wrap: true, sub: `<span class="om-sub">${sub}</span>`, cls: 'cs-row--double cs-row--check om-task' });
  }
  /* „…“ an jeder Aufgabe wie heute (VN 15): 44×44, öffnet dasselbe Menü wie langes Drücken. Der Knopf liegt im rechten
     Innenrand, den die Zeile dafür frei hält (omni.css .om-li--more), darum data-overlap-ok für die Layout-Prüfung. */
  const moreBtn = t => `<button class="cs-icon-button om-more" type="button" data-action="om-more" data-id="${t.id}" aria-label="Aktionen: ${esc(t.title)}" aria-haspopup="menu" data-fk="btn:more:${t.id}" data-overlap-ok>${I('omMore')}</button>`;
  /* PR 6: Fälligkeit in der Unterzeile statt in einer rechten Spalte, damit der Titel ≥ 230 px Breite behält */
  function focusRow(t, { home } = {}) {
    const sub = t.next ? (t.ready ? `Schritt bereit: ${esc(t.ready)}` : `Als Nächstes: ${esc(t.next)}`) : 'Noch kein nächster Schritt';
    const due = t.due ? `<b class="om-due ${t.tone === 'negative' ? 'cs-tone-negative' : 'cs-tone-accent'}">${t.due}${t.dueSub ? ` <span class="cs-num">${t.dueSub}</span>` : ''}</b> · ` : '';
    return row({ key: `fk:${t.id}`, tab: 'fokus', lead: ring(t.ring), title: esc(t.title), wrap: true, sub: `<span>${due}${sub}</span>`, cls: `cs-row--double om-fkrow${home ? ' om-fkrow--home' : ''}` });
  }
  function houseRow(h) {
    const on = S.done.has(h.id);
    return row({ key: `task:${h.id}`, action: 'task', id: h.id, attrs: `role="checkbox" aria-checked="${on}"`, lead: `<span class="cs-check">${I('check')}</span>`, title: esc(h.title), wrap: true, sub: `<span>${h.sub}</span>`,
      meta: `<span class="${h.tone ? 'cs-tone-warning' : ''}">${h.when}</span>`, cls: 'cs-row--double cs-row--check' });
  }
  function factRow(f) {
    const o = { key: `fact:${f.id}`, lead: glyphMark(f.icon, f.icon === 'omTrain' ? 'accent' : ''), title: esc(f.title), wrap: true, sub: `<span>${f.sub}</span>`, cls: 'cs-row--double om-fact' };
    if (f.push) o.push = f.push; else if (f.tab) o.tab = f.tab;
    return row(o);
  }

  /* ---------- Entscheiden-Karte ---------- */
  const decideActs = x => ({ Mail: ['Erledigt', 'Antworten'], Vorschlag: ['Annehmen', 'Ablehnen'], Frage: ['Heizungsfirma Oberholzer', 'Hauswart'], Wochenplan: ['Übernehmen', 'Ansehen'], Hinweis: ['Verstanden', 'Öffnen'], Bericht: ['Verstanden', 'Run öffnen'] }[x.kind] || ['Erledigt', 'Öffnen']);
  function propRow(x, p) {
    const added = S.omAdded.has(p.id);
    return `<li data-id="prop:${p.id}"><div class="cs-row cs-row--double cs-row--nolead om-prop"><span class="cs-row__body"><span class="cs-row__title cs-row__title--wrap">${esc(p.title)}</span><span class="cs-row__subtitle om-wrap"><span>${p.sub}</span></span></span>
      <span class="cs-row__end">${added ? `<span class="om-added">${I('check', 'cs-i cs-i--inline')}Hinzugefügt</span>` : btn('Hinzufügen', { kind: 'secondary', action: 'om-add', id: `${x.id}/${p.id}`, compact: true, fk: `btn:om-add:${p.id}`, attrs: `aria-label="${esc(p.title)} hinzufügen"` })}</span><span></span></div></li>`;
  }
  function decideCard() {
    const L = decideList();
    if (!L.length) return `<p class="om-empty">Nichts zu entscheiden. Neue Karten erscheinen hier.</p>`;
    const i = Math.min(S.omDec, L.length - 1), x = L[i], nx = L[i + 1];
    const [a, b] = decideActs(x);
    const route = isMail(x) ? `mail:${x.id}` : `card:${x.id}`;
    return `<div class="om-dc" aria-roledescription="Karte" aria-label="${i + 1} von ${L.length}">
      <a class="om-dc__from" href="${hrefFor(route)}" data-push="${route}" data-fk="dc:open">${leadOf(x)}<span class="om-dc__who"><b>${esc(isMail(x) ? x.from : `${x.kind} ${x.from}`)}</b><span><span>${isMail(x) ? 'Mail' : x.kind}</span> · <span class="cs-num">${x.time}</span></span></span></a>
      <h3 class="om-dc__t">${esc(x.title)}</h3>
      <p class="om-dc__label">Zusammenfassung</p><p class="om-dc__sum">${esc(x.sum)}</p>
      ${x.props ? group(x.props.map(p => propRow(x, p)), 'om-props') : ''}
      <div class="om-acts">${btn(a, { kind: 'tinted', action: 'om-decide', id: x.id, compact: true, fk: `btn:dc-a` })}${btn(b, { kind: 'secondary', action: b === 'Antworten' || b === 'Öffnen' || b === 'Ansehen' || b === 'Run öffnen' ? 'om-open' : 'om-decide', id: x.id, compact: true, fk: `btn:dc-b` })}</div>
      ${nx ? `<a class="om-dc__next" href="${hrefFor(isMail(nx) ? `mail:${nx.id}` : `card:${nx.id}`)}" data-push="${isMail(nx) ? `mail:${nx.id}` : `card:${nx.id}`}" data-fk="dc:next"><span>Danach: ${L.slice(i + 1, i + 4).map(y => y.kind).join(', ')}${L.length - i > 4 ? ' …' : ''}</span>${chev()}</a>` : ''}
    </div>`;
  }
  const pager = () => {
    const n = decideList().length, i = Math.min(S.omDec, Math.max(0, n - 1));
    return `<span class="om-pager"><button class="cs-icon-button" type="button" data-action="om-dec" data-id="-1" aria-label="Vorherige Karte" data-fk="btn:dec-prev"${i <= 0 ? ' disabled' : ''}>${I('chevL')}</button><span class="om-pager__n cs-num" aria-live="polite">${n ? i + 1 : 0} von ${n}</span><button class="cs-icon-button" type="button" data-action="om-dec" data-id="1" aria-label="Nächste Karte" data-fk="btn:dec-next"${i >= n - 1 ? ' disabled' : ''}>${I('chevR')}</button></span>`;
  };

  /* ---------- Panels von Heute ---------- */
  const P = {
    review: () => panel('review', 'Rückblick KW 49', { sub: '3 offen', link: `<button class="om-pn__a" type="button" data-action="toast" data-id="Rückblick: im Entwurf nicht ausgebaut" data-fk="btn:review">Durchgehen${I('chevR', 'cs-i om-pn__chev')}</button>`,
      body: `<ul class="om-lines" role="list">${REVIEW.map(t => `<li>${esc(t)}</li>`).join('')}</ul>` }),
    nextweek: () => {
      const n = S.omPick.size;
      return panel('nextweek', 'Deine nächste Woche', { sub: `7.–13.${NB}Dez. · <span class="om-pick-n">${n} von 3</span>`,
        body: `${plist(NEXTWEEK.map(w => row({ key: `pick:${w.id}`, action: 'om-pick', id: w.id, attrs: `role="checkbox" aria-checked="${S.omPick.has(w.id)}"`, lead: `<span class="cs-check">${I('check')}</span>`, title: esc(w.title), sub: `<span>${esc(w.sub)}</span>`, cls: 'cs-row--double cs-row--check om-pickrow' })))}
          <p class="om-pn__label om-pn__label--row">Noch offen</p>
          ${plist(REVIEW.map((t, i) => row({ key: `pick:w${i + 4}`, action: 'om-pick', id: `w${i + 4}`, attrs: `role="checkbox" aria-checked="${S.omPick.has(`w${i + 4}`)}"`, lead: `<span class="cs-check">${I('check')}</span>`, title: esc(t), sub: '<span>Aus KW 49</span>', cls: 'cs-row--double cs-row--check om-pickrow' })))}
          <div class="om-acts om-acts--split">${btn('Als Fokus übernehmen', { kind: 'tinted', action: 'toast', id: 'Fokus für KW 50 übernommen', compact: true, fk: 'btn:nw-ok' })}${btn('Anpassen', { kind: 'secondary', action: 'toast', id: 'Anpassen: im Entwurf nicht ausgebaut', compact: true, fk: 'btn:nw-edit' })}</div>` });
    },
    step: () => {
      const t = TASKS.find(x => x.id === 't2');
      return `<section class="om-pn om-step" aria-labelledby="om-step"><div class="om-step__top">${ring([0, 1], 'Schritt 1 von 1, offen')}<div class="om-step__txt"><p class="om-step__k"><span class="om-step__kk">Schritt für heute</span> · ${esc(t.title)}</p><h2 class="om-step__t" id="om-step">Werkstatt anrufen</h2></div></div>
        <p class="om-step__when"><span class="om-time cs-num">${I('clock', 'cs-i cs-i--inline')}19:30</span><span>1 Std 8 Min frei</span></p>
        <div class="om-acts">${btn('Starten', { kind: 'ink', action: 'toast', id: 'Schritt gestartet', icon: 'arrowRight', compact: true, fk: 'btn:step-go' })}${btn('Nicht jetzt', { kind: 'secondary', action: 'toast', id: 'Schritt auf später gelegt', compact: true, fk: 'btn:step-later' })}<button class="cs-icon-button om-ask" type="button" data-action="om-ask" aria-label="In Claude fragen" data-fk="btn:step-ask">${I('omChat')}</button></div></section>`;
    },
    weather: () => panel('weather', 'Wetter', { link: `<span class="om-here"><i aria-hidden="true"></i>hier bist du</span>`,
      body: WEATHER.map(w => `<div class="om-wx${w.here ? ' is-here' : ''}"><p class="om-wx__place">${whoDot(w.who)}<b>${w.place}</b></p>
        <div class="om-wx__now">${I(w.icon, 'cs-i om-wx__icon')}<span class="om-wx__t cs-num">${w.t}°</span><span class="om-wx__txt"><b>${w.text}</b><span class="cs-num">${w.range}${w.extra ? ` · ${w.extra}` : ''}</span></span></div>
        <ol class="om-wx__days" role="list">${w.days.map(d => `<li class="${d.here ? 'is-here' : ''}"><span>${d.d}</span><b class="cs-num">${d.i ? I(d.i, 'cs-i cs-i--inline') : ''}${d.t}</b>${d.here ? sr(', hier bist du') : ''}</li>`).join('')}</ol></div>`).join('') }),
    facts: () => panel('facts', 'Wichtig', { sub: 'heute und morgen',
      body: `${plist(FACTS.map(factRow))}<p class="om-pn__label om-pn__label--row">${I('sunrise', 'cs-i cs-i--inline')}<span>Morgen</span><span class="om-pn__label-r">Sonntag · Talbach ${whoDot('M', 'om-who--sm')}</span></p>${plist(FACTS_TOMORROW.map(factRow))}` }),
    house: () => panel('house', 'Familien-To-do', { sub: `1 neu · ${HOUSE.filter(h => !S.done.has(h.id)).length} offen`, link: `<button class="om-pn__a" type="button" data-action="toast" data-id="Familien-To-do öffnet die geteilte Liste (im Entwurf nicht ausgebaut)" data-fk="pn:house">Öffnen${I('arrowUpRight', 'cs-i om-pn__chev')}</button>`,
      body: plist(HOUSE.map(houseRow)) }),
    decide: () => panel('decide', 'Entscheiden', { link: pager(), body: decideCard(), cls: 'om-pn--decide' }),
    day: () => panel('day', 'Der Tag', { sub: `jetzt 09:30 · ${whoDot('home', 'om-who--sm')}Talbach`, link: pnLink('Tag', { push: 'day:heute', srl: 'anzeigen' }),
      body: timeline(DAY, { allDay: ['Geburtstag Grossmutter'] }) }),
    week: () => panel('week', 'KW 49', { sub: `30.${NB}Nov. – 6.${NB}Dez.`, body: weekbar() }),
    focus: () => panel('focus', 'Auch im Fokus', { sub: '2 weitere', link: pnLink('Fokus', { tab: 'fokus' }), body: plist(TASKS.filter(t => t.when === 'fokus' && t.id !== 't2').map(t => focusRow(t, { home: true }))) }),
    agents: () => panel('agents', 'Agents', { sub: 'letzte Runs', link: pnLink('Alle', { tab: 'agents', srl: 'Agents' }),
      body: plist([RUNS[0], RUNS[3]].map(r => row({ key: `hr:${r.id}`, push: `run:${r.id}`, lead: agentMark(r.agent), title: esc(r.title), sub: `<span>${r.changes} Änderungen${r.cards ? ` · ${r.cards} Karten` : ''}</span>`, meta: 'Di', cls: 'cs-row--double' }))) }),
  };

  /* ---------- KI-Ort (DE 1): Agent-Karte ---------- */
  /* Ständiger Ort der KI in Omni: die Karte von Planner oben in Agents und im Filter „Von der KI“. Die Shell (cs.kiPlace)
     liefert Zustand und Lichtkante (E Kante, F leise, A bis D nur Text); Omni liefert Monogramm und Wörter.
     Während Planner arbeitet: „Planner arbeitet …“, danach die Zahl der Vorschläge. Antippen öffnet die Vorschläge. */
  const kiCard = () => {
    if (!cs.kiPlace) return cs.suggestEntry('omni');
    const n = suggestList().length;
    const done = n ? `${n} ${n === 1 ? 'Vorschlag' : 'Vorschläge'} von Planner` : 'Planner ist fertig';
    return cs.kiPlace('omni', group([row({ key: 'ki:planner', push: 'suggest:omni', lead: agentMark('P'), cls: 'cs-row--double om-kirow',
      title: `<span data-ki-busy>Planner arbeitet …</span><span data-ki-done>${done}</span>`,
      sub: `<span data-ki-busy>Prüft Kalender, Mails und Aufgaben</span><span data-ki-done>Nichts wird angelegt, bevor du übernimmst</span>` })]), { cls: 'om-ki' });
  };

  /* ---------- Seiten ---------- */
  const askBtn = () => `<button class="cs-icon-button om-askbar" type="button" data-action="om-ask" aria-label="In Claude fragen" data-fk="btn:ask">${I('omChat')}</button>`;
  const roots = {
    home() {
      const col1 = ['review', 'nextweek', 'step', 'weather', 'facts', 'house'], col2 = ['decide', 'day', 'week', 'focus', 'agents'];
      return {
        title: 'Heute', wide: true, actions: askBtn(),
        html: `<div class="om-cols"><div class="om-col">${col1.map(k => P[k]()).join('')}</div><div class="om-col">${col2.map(k => P[k]()).join('')}</div></div>`,
      };
    },
    mail() {
      const st = filt('mail');
      const L = inbox();
      const cl = [{ id: 'all', label: 'Alle', count: open().length }, { id: 'mail', label: 'Mail', count: open().filter(isMail).length }, { id: 'ki', label: 'Von der KI', count: open().filter(isKi).length }, { id: 'done', label: 'Erledigt', count: L.filter(x => S.omDone.has(x.id)).length }];
      return {
        title: 'Inbox', count: open().length, actions: askBtn(),
        /* VN 16: die vier Filter als Text-Reiter wie heute (passen in 362 px, kein Abschneiden); gleiche Filterlogik wie die Chips */
        sticky: chips(cl, st.chip).replace('class="cs-chips-wrap"', 'class="cs-chips-wrap om-tabs"'),
        results: () => {
          const l = st.chip === 'done' ? L.filter(x => S.omDone.has(x.id)) : open().filter(x => st.chip === 'all' || (st.chip === 'mail' ? isMail(x) : isKi(x)));
          const head = st.chip === 'ki' ? kiCard() : '';
          /* VN 22: „Als Nächstes“ zählt im aktiven Filter (Von der KI: 1 von 7); unter „Erledigt“ gibt es kein Als Nächstes */
          const next = st.chip === 'done' || !l.length ? '' : `<p class="om-next" role="status">Als Nächstes <span class="cs-num">1 von ${l.length}</span></p>`;
          return `${head}${next}${l.length ? group(l.map(inboxRow), 'om-inbox') : cs.empty('inbox', 'Hier ist nichts mehr offen.')}`;
        },
      };
    },
    tasks() {
      const st = filt('tasks');
      const T = tasks();
      const W = { fokus: 'Fokus · KW 49', woche: 'Diese Woche', jederzeit: 'Jederzeit', lange: 'Lange offen' };
      /* PR 7 / VN 22: alle Zahlen zählen offene Aufgaben (Titel 9 = Alle 9), erledigte stehen weiter in ihrer Gruppe */
      const openIn = id => T.filter(t => (id === 'all' || t.when === id) && !S.done.has(t.id)).length;
      const cl = [{ id: 'all', label: 'Alle', count: openIn('all') }, ...Object.entries(W).map(([id, label]) => ({ id, label: id === 'fokus' ? 'Fokus' : label, count: openIn(id) }))];
      return {
        title: 'Aufgaben', count: openTasks().length, actions: askBtn(),
        sticky: `<div class="om-new"><label class="om-new__f">${I('plus')}<span class="cs-sr">Neue Aufgabe</span><input type="text" placeholder="Neue Aufgabe …" enterkeyhint="done" autocomplete="off" data-om-new data-fk="om-new"></label></div>${chips(cl, st.chip)}`,
        results: () => Object.entries(W).filter(([id]) => st.chip === 'all' || st.chip === id).map(([id, label]) => {
          const g = T.filter(t => t.when === id); if (!g.length) return '';
          const side = id === 'fokus' ? `<a class="cs-section__link" href="${hrefFor(null, 'fokus')}" data-tab="fokus" data-fk="link:fokus">Öffnen</a>` : sideText(`<span class="cs-num">${g.filter(t => !S.done.has(t.id)).length}</span> offen`);
          if (id === 'fokus') return section(label, side) + group(g.map(t => focusRow(t)));
          if (id === 'lange') return section(label, side) + group(g.map(t => row({ key: `task:${t.id}`, action: 'task', id: t.id, menu: `task:${t.id}`, liCls: 'om-li--more', attrs: `role="checkbox" aria-checked="${S.done.has(t.id)}"`, lead: `<span class="cs-check">${I('check')}</span>`, title: esc(t.title), wrap: true, sub: `<span>${t.since}</span>`, cls: 'cs-row--double cs-row--check',
            after: `<div class="om-long">${btn('Behalten', { kind: 'quiet', action: 'toast', id: 'Behalten', compact: true, fk: `btn:keep:${t.id}` })}${btn('In 3 Monaten wieder', { kind: 'quiet', action: 'toast', id: 'Kommt im März wieder', compact: true, fk: `btn:later:${t.id}` })}${btn('Nächste Woche in den Fokus', { kind: 'quiet', action: 'toast', id: 'Für KW 50 vorgemerkt', compact: true, fk: `btn:fokus:${t.id}` })}</div>${moreBtn(t)}` })), 'om-longs');
          return section(label, side) + group(g.map(taskRow));
        }).join('') + `<p class="om-foot"><button class="om-foot__btn" type="button" data-action="toast" data-id="Zurückgestellt: im Entwurf nicht ausgebaut" data-fk="btn:deferred"><span>Zurückgestellt</span><span class="cs-num">1</span>${I('chevD', 'cs-i')}</button></p>`,
      };
    },
    fokus() {
      const st = filt('fokus');
      const kw = st.seg || 'kw49';
      const F = TASKS.filter(t => t.when === 'fokus');
      const card = t => {
        const head = `<div class="om-fk__h">${ring(t.ring)}<div><p class="om-fk__k">Fokus ${t.n}${t.ring[1] ? ` · ${t.ring[0]} von ${t.ring[1]} Unteraufgaben` : ''}${t.status ? ` · <span class="${t.tone === 'negative' ? 'cs-tone-negative' : ''}">${t.status}</span>` : ''}</p><h2 class="om-fk__t">${esc(t.title)}</h2></div></div>`;
        let body;
        if (t.id === 't1') body = `<p class="om-pn__label">Nächster Schritt</p><p class="om-fk__next">${esc(t.next)}</p><div class="om-acts">${btn('Aufgabe erledigen', { kind: 'ink', action: 'toast', id: 'Aufgabe erledigt', compact: true, fk: 'btn:f1-done' })}${btn('Bearbeiten', { kind: 'secondary', action: 'toast', id: 'Bearbeiten: im Entwurf nicht ausgebaut', compact: true, fk: 'btn:f1-edit' })}</div>`;
        else if (t.id === 't2') body = `<p class="om-pn__label">Nächster Schritt · vorbereitet von Planner · <span class="cs-num">06:30</span></p><p class="om-fk__next">Werkstatt anrufen</p><p class="om-fk__txt">Telefonnummer und Öffnungszeiten stehen unten.</p><div class="om-acts">${btn('Erledigt', { kind: 'tinted', action: 'toast', id: 'Schritt erledigt', compact: true, fk: 'btn:f2-done' })}${btn('Nicht jetzt', { kind: 'secondary', action: 'toast', id: 'Schritt auf später gelegt', compact: true, fk: 'btn:f2-later' })}</div><div class="om-quiet">${btn('Ganze Aufgabe erledigen', { kind: 'quiet', action: 'toast', id: 'Aufgabe erledigt', compact: true, fk: 'btn:f2-all' })}</div>`;
        else body = `<p class="om-pn__label">Noch kein nächster Schritt</p><div class="om-acts">${btn('Schritt vorbereiten lassen', { kind: 'tinted', action: 'toast', id: 'Planner bereitet den Schritt vor', compact: true, fk: 'btn:f3-prep' })}${btn('Selbst notieren', { kind: 'secondary', action: 'toast', id: 'Selbst notieren: im Entwurf nicht ausgebaut', compact: true, fk: 'btn:f3-note' })}</div><div class="om-quiet">${btn('Mit Hinweis vorbereiten', { kind: 'quiet', action: 'toast', id: 'Hinweis: im Entwurf nicht ausgebaut', compact: true, fk: 'btn:f3-hint' })}${btn('Aufgabe erledigen', { kind: 'quiet', action: 'toast', id: 'Aufgabe erledigt', compact: true, fk: 'btn:f3-done' })}</div>`;
        return `<section class="om-pn om-fk" aria-label="Fokus ${t.n}">${head}<div class="om-fk__b">${body}</div></section>`;
      };
      return {
        title: 'Fokus', actions: askBtn(),
        html: `<div class="om-kw">${segment([{ id: 'kw49', label: 'KW 49' }, { id: 'kw50', label: 'KW 50' }], kw, 'Woche')}${btn('Fokus ändern', { kind: 'quiet', action: 'toast', id: 'Fokus ändern: im Entwurf nicht ausgebaut', icon: 'refresh', compact: true, fk: 'btn:fk-change' })}</div>
          ${kw === 'kw49' ? `${stats([{ label: 'erledigt', value: `0${NB}von${NB}3` }, { label: 'Schritte bereit', value: '<span class="cs-tone-accent">3</span>' }, { label: 'Unteraufgaben', value: `0${NB}von${NB}1` }]).replace('class="cs-stats"', 'class="cs-stats om-stats--fit"')}
          <section class="om-pn om-pn--flush" aria-label="Woche 49">${weekbar()}</section>
          ${F.map(card).join('')}
          ${panel('more', 'Weitere Schritte', { sub: '2', body: plist([row({ key: 'ws:1', tab: 'tasks', lead: agentMark('P'), title: 'Unterlagen sortieren', sub: '<span>Nächster Schritt · <span class="cs-num">06:30</span></span>', cls: 'cs-row--double' }), row({ key: 'ws:2', tab: 'tasks', lead: agentMark('P'), title: 'Drei Offerten vergleichen', sub: '<span>Stromanbieter wechseln</span>', cls: 'cs-row--double' })]) })}`
          : `<div class="cs-empty" role="status">${I('target')}<p class="cs-empty__title">KW 50 ist noch offen</p><p>Am Sonntag schlägt Planner bis zu drei Aufgaben vor. Du kannst sie schon jetzt wählen.</p>${btn('Fokus wählen', { kind: 'secondary', action: 'toast', id: 'Fokus wählen: im Entwurf nicht ausgebaut', compact: true, fk: 'btn:fk-pick' })}</div>`}`,
      };
    },
    agents() {
      const need = ['c2', 'c1'].map(item).filter(x => !S.omDone.has(x.id));
      const agentRow = k => { const a = AGENTS[k]; return row({ key: `agent:${a.id}`, push: `agent:${a.id}`, lead: agentMark(k), title: a.name, sub: `<span>${a.care}</span>`, value: `<span class="om-ag__next${a.next === 'Pausiert' ? ' om-ag__next--off' : ''}">${a.next}</span>`, meta: a.nextSub, cls: 'cs-row--double om-agrow' }); };
      return {
        title: 'Agents', actions: askBtn(),
        html: `${stats([{ label: 'Karten in 7 Tagen', value: '12' }, { label: 'angenommen', value: '<span class="cs-tone-accent">9</span>' }, { label: 'USD im Dezember', value: '25.68' }]).replace('class="cs-stats"', 'class="cs-stats om-stats--s"')}
          ${kiCard()}
          ${panel('need', 'Braucht dich', { sub: `${need.length}`, body: plist(need.map(x => row({ key: `need:${x.id}`, push: `card:${x.id}`, lead: agentMark(x.agent), title: esc(x.title), sub: `<span>${x.kind} von Planner${x.kind === 'Frage' ? ' · Firma oder Hauswart?' : ''}</span>`, meta: x.time, cls: 'cs-row--double' }))) })}
          ${panel('agentlist', 'Agents', { sub: '2', body: plist([agentRow('P'), runRow(RUNS[0]), agentRow('C'), runRow(RUNS[1])]) })}
          ${panel('hints', 'Deine Hinweise', { sub: `${HINTS.filter(h => !S.omHint.has(h.id)).length}`, body: plist([...HINTS.filter(h => !S.omHint.has(h.id)).map(h => row({ key: `hint:${h.id}`, lead: glyphMark('omNote'), title: esc(h.text), wrap: true, sub: `<span>${h.sub}</span>`, trail: `<button class="cs-icon-button om-x" type="button" data-action="om-hint-x" data-id="${h.id}" aria-label="Hinweis entfernen" data-fk="btn:hint-x:${h.id}">${I('x')}</button>`, cls: 'cs-row--double' })),
            row({ key: 'hint:add', action: 'toast', id: 'Hinweis hinzufügen: im Entwurf nicht ausgebaut', lead: glyphMark('plus'), title: 'Hinweis hinzufügen', cls: 'om-addrow' })]) })}
          ${panel('others', 'Andere', { sub: '1', body: plist([agentRow('L')]) })}`,
      };
    },
  };

  /* ---------- Detailseiten ---------- */
  const nextOf = id => { const L = open(); const i = L.findIndex(x => x.id === id); return { x: L[i + 1] || L[0], n: Math.min(i + 2, L.length), N: L.length }; };
  /* VN 13: „Als Nächstes n von m · Öffnen ›“ steht fest über der Aktionsleiste, damit „durchgehen“ immer einen Schritt hat */
  const nextBar = id => {
    const { x, n, N } = nextOf(id); if (!x || x.id === id) return '';
    const r = isMail(x) ? `mail:${x.id}` : `card:${x.id}`;
    return `<a class="om-nextbar" href="${hrefFor(r)}" data-push="${r}" data-fk="next:${x.id}"><span class="om-nextbar__k">Als Nächstes <span class="cs-num">${n} von ${N}</span></span><span class="om-nextbar__t">${esc(x.title)}</span><span class="om-nextbar__a">Öffnen${I('chevR', 'cs-i')}</span></a>`;
  };
  const withNext = (id, foot) => `${nextBar(id)}${foot || ''}`;
  const head = (x, title) => `<div class="om-dh"><p class="om-dh__k">${leadOf(x)}<span><b>${esc(isMail(x) ? x.from : x.kind)}</b><span>${isMail(x) ? 'Mail' : esc(x.from)} · <span class="cs-num">${x.time}</span></span></span></p><h1 class="cs-hero__title om-dh__t" tabindex="-1">${esc(title || x.title)}</h1></div>`;
  const duo = (a, b, id, more = '') => `<div class="om-duo">${btn(a, { kind: 'ink', action: 'om-decide', id, fk: 'btn:duo-a' })}${btn(b, { kind: 'secondary', action: /Antworten|Run öffnen|Ansehen|Öffnen/.test(b) ? 'om-open' : 'om-decide', id, fk: 'btn:duo-b' })}${more}</div>`;
  const details = {
    mail(id) {
      const x = item(id);
      return {
        title: x.title, bar: 'Inbox', h1: 'hero',
        html: `${head(x)}
          ${section('Zusammenfassung')}<p class="om-dsum">${esc(x.sum)}</p>
          ${x.props ? section('Aus dieser Mail', sideText(`${x.props.length} Vorschläge`)) + group(x.props.map(p => propRow(x, p)), 'om-props') : ''}
          ${section('Mail')}${cs.prose((x.body || [x.sum]).map(esc))}
          ${S.sent.has(x.id) ? `<p class="cs-sentnote">${I('send', 'cs-i')}Antwort gesendet</p>` : ''}`,
        footer: withNext(id, S.omDone.has(id) ? btn('Wieder öffnen', { kind: 'secondary', action: 'om-reopen', id, block: true, fk: 'btn:reopen' }) : duo('Erledigt', 'Antworten', id)),
      };
    },
    card(id) {
      const x = item(id);
      let extra = '', foot;
      const [a, b] = decideActs(x);
      if (x.kind === 'Vorschlag' && id === 'c1') {
        const subs = [{ id: 's1', t: 'Neuen Termin bestätigen' }, { id: 's2', t: 'Garantieformular für die Waschmaschine ausfüllen' }];
        extra = `${section('Für dich übrig', sideText(`<span class="cs-num">${subs.filter(s => S.omSub.has(s.id)).length} von 2</span>`))}${group(subs.map(s => row({ key: `sub:${s.id}`, action: 'om-sub', id: s.id, attrs: `role="checkbox" aria-checked="${S.omSub.has(s.id)}"`, lead: `<span class="cs-check">${I('check')}</span>`, title: s.t, wrap: true, cls: 'cs-row--check' })))}
          ${section('Neuer Termin')}${group([row({ key: 'slot', lead: `<span class="om-date" aria-hidden="true"><b>Fr</b><span class="cs-num">11</span></span>`, title: 'Freitag 07:45–08:30', sub: `<span class="cs-num">Fr${NB}11.${NB}Dez. · 07:45–08:30</span>`, cls: 'cs-row--double' })])}
          ${section('Beim Annehmen')}${group([row({ key: 'onaccept', action: 'om-sub', id: 's3', attrs: `role="checkbox" aria-checked="${S.omSub.has('s3')}"`, lead: `<span class="cs-check">${I('check')}</span>`, title: 'Kaminfeger am Lindenweg anrufen', sub: '<span>neue Aufgabe · fällig morgen</span>', cls: 'cs-row--double cs-row--check' })])}`;
        foot = duo('Annehmen', 'Ablehnen', id, btn('Später', { kind: 'quiet', action: 'om-later', id, fk: 'btn:duo-c' }));
      } else if (x.kind === 'Frage') {
        extra = `<p class="om-q">Firma oder Hauswart?</p><div class="om-choices">${['Heizungsfirma Oberholzer', 'Hauswart'].map((o, i) => btn(o, { kind: 'secondary', action: 'om-decide', id, fk: `btn:choice:${i}` })).join('')}</div>
          <div class="om-quiet">${btn('Andere Antwort', { kind: 'quiet', action: 'toast', id: 'Andere Antwort: im Entwurf nicht ausgebaut', icon: 'omChat', compact: true, fk: 'btn:q-other' })}${btn('Notiz hinzufügen', { kind: 'quiet', action: 'toast', id: 'Notiz: im Entwurf nicht ausgebaut', icon: 'pencil', compact: true, fk: 'btn:q-note' })}</div>`;
        foot = '';
      } else if (x.kind === 'Wochenplan') {
        const plan = [['Freitag', `Fr${NB}11.${NB}Dez.`, `Steuererklärung: ${LIEG} zusammenstellen`, '19:00–20:30 · Block · Frist am 30.'], ['Samstag', `Sa${NB}12.${NB}Dez.`, 'Velo-Service bei der Velowerkstatt anmelden', 'Aufgabe bekommt dieses Datum'], ['Donnerstag', `Do${NB}10.${NB}Dez.`, 'Elternabend Primarschule Weiher', '19:30–21:00 · Block']];
        extra = `${section('Der Plan', sideText('4 Einträge'))}${plan.map(([d, dd, t, s], i) => `<p class="om-plan__d"><b>${d}</b> <span class="cs-num">${dd}</span></p>${group([row({ key: `plan:${i}`, title: esc(t), wrap: true, sub: `<span class="cs-num">${s}</span>`, cls: 'cs-row--double', extra: `<span class="om-acts om-acts--row">${btn('Behalten', { kind: 'quiet', action: 'toast', id: 'Behalten', compact: true, fk: `btn:plan-keep:${i}` })}${btn('Verwerfen', { kind: 'quiet', action: 'toast', id: 'Verworfen', compact: true, fk: `btn:plan-drop:${i}` })}</span>` })])}`).join('')}`;
        foot = duo('Übernehmen', 'Später', id);
      } else if (x.kind === 'Hinweis' && x.agent) {
        extra = `${kv([{ k: 'Neue Prämie', v: chf('554.30'), num: true }, { k: 'Bisher', v: chf('486.20'), num: true }, { k: 'Kündigen bis', v: '30. September' }])}
          ${section('Preisvergleich', sideText('Hausrat, 120’000 CHF'))}${group([['EV', 'Example Versicherung', 'Hausrat Basis', '398.00'], ['MA', 'Muster Assekuranz', 'Hausrat Plus', '421.50']].map(([i, n, s, v]) => row({ key: `cmp:${i}`, lead: initials(i), title: n, sub: `<span>${s} · pro Jahr</span>`, value: chf(v), cls: 'cs-row--double' })))}
          <p class="om-src">Aus dem Web, nicht geprüft · researcher · Gestern</p>`;
        foot = duo('Verstanden', 'Öffnen', id);
      } else if (x.kind === 'Bericht') {
        extra = `${kv([{ k: 'Steuerbetrag', v: `${chf('12\'846.55')} <span class="om-prov">provisorisch</span>`, num: true }, { k: 'Freie Stunden', v: U('7.50', 'h'), num: true }])}
          ${section('Annahmen', sideText('2'))}${group(['Die Werkstatt macht den Service am Morgen.', 'Papierkram geht am Montagabend.'].map((t, i) => row({ key: `ann:${i}`, title: t, wrap: true, cls: 'om-ann', extra: btn('Stimmt nicht', { kind: 'secondary', action: 'toast', id: 'Annahme korrigiert', icon: 'x', compact: true, fk: `btn:ann:${i}` }) })))}`;
        foot = duo('Verstanden', 'Run öffnen', id);
      } else {
        extra = x.text ? cs.prose([esc(x.text)]) : '';
        foot = x.acts ? btn(x.acts[0], { kind: 'ink', action: 'om-decide', id, block: true, fk: 'btn:duo-a' }) : duo(a, b, id);
      }
      return {
        title: x.title, bar: x.kind, h1: 'hero',
        html: `${head(x)}<p class="om-dsum">${esc(x.sum)}</p>${extra}`,
        footer: withNext(id, S.omDone.has(id) ? btn('Wieder öffnen', { kind: 'secondary', action: 'om-reopen', id, block: true, fk: 'btn:reopen' }) : foot),
      };
    },
    day() {
      return {
        title: 'Samstag, 5. Dez.', bar: 'Der Tag', h1: 'bar',
        html: `<p class="om-dayhead">${whoDot('home')}<span>Talbach · jetzt <span class="cs-num">09:30</span></span></p>
          <section class="om-pn" aria-label="Tagesablauf">${timeline(DAY, { allDay: ['Geburtstag Grossmutter'] })}</section>
          ${section('Morgen · Sonntag')}<section class="om-pn" aria-label="Morgen">${timeline([], { allDay: ['Teamsitzung Quartalsplanung und Budgetüberarbeitung', 'Schwimmkurs'] })}</section>`,
      };
    },
    run(id) {
      const r = RUNS.find(x => x.id === id), a = AGENTS[r.agent];
      return {
        title: r.title, bar: `${a.name} · ${r.when.split(' ')[0].replace(NB, ' ')}`, h1: 'hero',
        html: `<div class="om-dh"><p class="om-dh__k">${agentMark(r.agent)}<span><b>${a.name}</b><span class="cs-num">gestartet ${r.when}</span></span></p><h1 class="cs-hero__title om-dh__t" tabindex="-1">${esc(r.title)}</h1></div>
          ${stats([{ label: 'Minuten', value: r.dur }, { label: 'USD Kosten', value: r.cost.toFixed(2) }, { label: 'Aktionen', value: r.state === 'fail' ? '0' : '15' }])}
          ${r.state === 'fail' ? `<p class="om-dsum cs-tone-negative">Der Run hat nichts geändert. Der Schlüsselbund war nicht erreichbar.</p>` : `<div class="om-undo">${btn('Run rückgängig machen', { kind: 'secondary', action: 'toast', id: 'Run rückgängig gemacht', icon: 'undo', block: true, fk: 'btn:run-undo' })}<p class="om-src">Stellt alles wieder so her, wie es vor dem Run war.</p></div>
          ${section('Gelesen', sideText('11'))}${group([row({ key: 'rd:omni', lead: appMark('omni'), title: 'Omni', sub: '<span>Kalender, Aufgaben</span>', value: '7', cls: 'cs-row--double' }), row({ key: 'rd:paper', lead: appMark('paper'), title: 'Paper', sub: '<span>Dokumente</span>', value: '4', cls: 'cs-row--double' })])}
          ${section('Hinterlassen', sideText('4'))}${group([row({ key: 'lv:1', push: 'card:c5', lead: glyphMark('arrowRight', 'ink'), title: 'Werkstatt anrufen', sub: '<span>Nächster Schritt · Offen</span>', cls: 'cs-row--double' }), row({ key: 'lv:2', push: 'card:c3', lead: glyphMark('calendar', 'ink'), title: 'Wochenplan: Velo-Service, Steuererklärung und Elternabend', wrap: true, sub: '<span>Wochenplan · Offen</span>', cls: 'cs-row--double' })])}
          ${section('Änderungen', sideText('2'))}${group([row({ key: 'ch:1', title: 'Autoservice-Termin vereinbaren', wrap: true, sub: `<span class="cs-num">Fällig → Do${NB}3.${NB}Dez. · 09:30</span>`, meta: `<span class="cs-tone-positive">Behalten</span>`, cls: 'cs-row--double' }), row({ key: 'ch:2', title: 'Unterlagen sortieren', sub: '<span class="cs-num">Aufgabe hinzugefügt · 09:30</span>', meta: '<span class="cs-tone-positive">Behalten</span>', cls: 'cs-row--double' })])}
          <p class="om-src">${I('shield', 'cs-i cs-i--inline')}Nichts gesendet, nichts bezahlt, nichts gelöscht.</p>`}`,
      };
    },
    agent(id) {
      const k = Object.keys(AGENTS).find(x => AGENTS[x].id === id), a = AGENTS[k];
      return {
        title: a.name, bar: a.name, h1: 'hero',
        html: `<div class="om-dh"><p class="om-dh__k">${agentMark(k)}<span><b>Kümmert sich um</b><span>${a.care}</span></span></p><h1 class="cs-hero__title om-dh__t" tabindex="-1">${a.name}</h1></div>
          ${kv([{ k: 'Rhythmus', v: a.rhythm }, { k: 'Nächster Run', v: `${a.nextLong}${a.nextSub && !a.nextLong.includes(a.nextSub) ? ` · ${a.nextSub}` : ''}` }])}
          ${k === 'P' ? stats([{ label: 'USD diesen Monat', value: '12.84' }, { label: 'Runs diesen Monat', value: '4' }, { label: 'USD Budget je Run', value: '1.00' }]) : ''}
          ${section('Darf lesen')}${group([row({ key: 'al:omni', title: 'Omni', sub: '<span>Kalender, Aufgaben</span>', cls: 'cs-row--double' }), row({ key: 'al:mail', title: 'Mail', sub: '<span>Suche</span>', cls: 'cs-row--double' }), row({ key: 'al:paper', title: 'Paper', sub: '<span>Dokumente</span>', cls: 'cs-row--double' }), row({ key: 'al:web', title: 'Kein Web', sub: '<span>Nur, was in deinen Apps steht</span>', cls: 'cs-row--double' })])}
          ${section('Darf hinterlassen')}${group([row({ key: 'ah:omni', title: 'Omni', sub: '<span>Karten, Wochenplan</span>', cls: 'cs-row--double' }), row({ key: 'ah:nie', title: 'Nie', sub: '<span>Senden, bezahlen, unterschreiben, löschen</span>', cls: 'cs-row--double' })])}
          ${section('Runs', sideText(`${RUNS.filter(r => r.agent === k).length}`))}${group(RUNS.filter(r => r.agent === k).map(runRow))}`,
      };
    },
  };

  /* ---------- Vorschläge (gemeinsame Seite): die Vorschlags-Karten der Agents ---------- */
  const SUG = {
    c1: { kind: 'event', from: `Di${NB}8.${NB}Dez., 07:45`, to: `Fr${NB}11.${NB}Dez., 07:45`, why: 'Dienstag kollidiert mit dem Schulweg; Freitag ist frei.', done: 'Termin verschoben' },
    c6: { kind: 'task', from: 'Ohne Plan', to: 'Aufgabe: Geschenkliste für die Familie schreiben', why: 'Noch vier Wochen bis Weihnachten.', done: 'Aufgabe angelegt' },
    c7: { kind: 'task', from: 'Ohne Plan', to: '2 Aufgaben: Heizung entlüften, Gartenschlauch versorgen', why: 'Der erste Frost ist für Mittwoch angesagt.', done: 'Aufgaben angelegt', unsure: true },
  };
  const suggest = {
    sub: 'Von Planner', thinking: 'Planner prüft Kalender, Mails und Aufgaben', intro: 'Von Planner vorbereitet. Nichts wird angelegt oder verschoben, bevor du übernimmst.',
    list: () => suggestList().map(x => {
      const s = SUG[x.id];
      return { id: x.id, lead: agentMark(x.agent), title: esc(x.title), from: esc(s.from), to: `${I(s.kind === 'event' ? 'calendarPlus' : 'listChecks', 'cs-i cs-i--inline')}${esc(s.to)}`, why: s.why, unsure: s.unsure,
        src: { push: `card:${x.id}`, icon: 'omBot', label: `Vorschlag von Planner · ${x.time}` },
        apply: () => { S.applied.add(x.id); S.omDone.add(x.id); },
        undo: () => { S.applied.delete(x.id); S.omDone.delete(x.id); },
        done: s.done,
        sheet: () => ({ title: s.kind === 'event' ? 'Termin verschieben' : 'Aufgabe anlegen', ok: 'Fertig', busy: 'Wird gespeichert …', icon: 'check', rows: [{ k: 'Von', v: 'Planner' }], fields: [{ id: 'title', label: 'Titel', value: x.title }] }) };
    }),
  };

  /* ---------- Kontextmenü ---------- */
  const menus = {
    task: id => {
      const t = tasks().find(x => x.id === id); if (!t) return null;
      const on = S.done.has(id);
      return { label: t.title, groups: [
        [{ label: on ? 'Wieder öffnen' : 'Erledigt', icon: on ? 'undo' : 'checkCircle', run: () => toggleTask(id) },
          { label: 'Bearbeiten', icon: 'pencil', run: () => toast('Bearbeiten: im Entwurf nicht ausgebaut', { icon: 'info' }) },
          { label: 'In den Fokus nehmen', icon: 'target', run: () => toast('Für KW 50 vorgemerkt') },
          { label: 'Unteraufgabe hinzufügen', icon: 'listChecks', run: () => toast('Unteraufgabe: im Entwurf nicht ausgebaut', { icon: 'info' }) }],
        [{ label: 'Bis heute Abend zurückstellen', icon: 'clock', run: () => toast('Bis heute Abend zurückgestellt') },
          { label: 'Bis morgen zurückstellen', icon: 'sunrise', run: (key) => taskLater(id, key) },
          { label: 'Bis nächsten Montag zurückstellen', icon: 'calendar', run: () => toast('Bis Montag zurückgestellt') }],
        [{ label: 'Löschen', icon: 'trash', danger: true, run: (key) => removeTask(id, key) }],
      ] };
    },
    mail: id => {
      const x = item(id); if (!x) return null;
      const done = S.omDone.has(id);
      return { label: x.title, groups: [
        [{ label: done ? 'Wieder öffnen' : 'Erledigt', icon: done ? 'undo' : 'checkCircle', run: () => { done ? S.omDone.delete(id) : S.omDone.add(id); refreshTop(); updateTabbar(); } },
          { label: 'Als Aufgabe übernehmen', icon: 'listChecks', run: () => mailToTask(x) }],
        [{ label: 'Archivieren', icon: 'archive', run: (key) => removeRow(key, () => S.gone.add(id), () => S.gone.delete(id), 'Mail archiviert') }],
      ] };
    },
  };

  /* ---------- Handlungen ---------- */
  function toggleTask(id) {
    const on = !S.done.has(id);
    on ? S.done.add(id) : S.done.delete(id);
    refreshTop();
    if (on) toast('Aufgabe erledigt', { action: 'Widerrufen', onAction: () => { S.done.delete(id); refreshTop(); } });
  }
  function taskLater(id, key) {
    const li = topPage()?.querySelector(`[data-fk="${CSS.escape(key)}"]`)?.closest('li');
    flip(topPage(), () => { S.later.add(id); refreshTop(); }, li);
    toast('Auf morgen verschoben', { action: 'Widerrufen', onAction: () => { S.later.delete(id); refreshTop(); } });
  }
  function mailToTask(x) {
    const id = `x${x.id}`;
    if (S.extraTasks.some(t => t.id === id)) return toast('Aufgabe gibt es schon', { icon: 'info' });
    S.extraTasks.push({ id, title: x.title, when: 'woche', date: 'Fr.', list: 'Aus der Inbox' });
    toast('Aufgabe angelegt', { action: 'Widerrufen', onAction: () => { S.extraTasks = S.extraTasks.filter(t => t.id !== id); } });
  }
  const removeTask = (id, key = `task:${id}`) => removeRow(key, () => S.taskGone.add(id), () => S.taskGone.delete(id), 'Aufgabe gelöscht');
  function decide(id, label) {
    const onDetail = topPage()?.classList.contains('cs-page--pushed');
    S.omDone.add(id); S.read.add(id);
    const undo = () => { S.omDone.delete(id); refreshTop(); updateTabbar(); };
    if (onDetail) { back(); setTimeout(() => { updateTabbar(); toast(label, { action: 'Widerrufen', onAction: undo }); }, 40); return; }
    refreshTop(); updateTabbar();
    toast(label, { action: 'Widerrufen', onAction: undo });
  }
  const doneLabel = (x, b) => ({ Erledigt: 'Erledigt', Annehmen: 'Angenommen', Ablehnen: 'Abgelehnt', Übernehmen: 'Wochenplan übernommen', Verstanden: 'Erledigt' }[b] || (x.kind === 'Frage' ? 'Antwort gespeichert' : 'Erledigt'));

  /* Neue Aufgabe: Enter legt an (eigenes Feld, nicht die gemeinsame Suche) */
  appEl.addEventListener('keydown', e => {
    const inp = e.target.closest?.('[data-om-new]');
    if (!inp || e.key !== 'Enter') return;
    e.preventDefault();
    const v = inp.value.trim(); if (!v) return;
    const id = `n${Date.now()}`;
    S.extraTasks.push({ id, title: v, when: 'jederzeit', list: 'Neu' });
    inp.value = '';
    refreshTop();
    appEl.querySelector('.cs-page.is-top [data-om-new]')?.focus({ preventScroll: true });
    toast('Aufgabe angelegt', { action: 'Widerrufen', onAction: () => { S.extraTasks = S.extraTasks.filter(t => t.id !== id); refreshTop(); } });
  });

  const swipes = { task: { remove: id => removeTask(id), done: id => toggleTask(id) } };

  const actions = {
    'task-later': (b, id) => taskLater(id, `task:${id}`),
    'task-delete': (b, id) => removeTask(id),
    task: (b, id) => {
      const on = !S.done.has(id);
      on ? S.done.add(id) : S.done.delete(id);
      b.setAttribute('aria-checked', String(on));
      if (on) toast('Aufgabe erledigt', { action: 'Widerrufen', onAction: () => { S.done.delete(id); appEl.querySelectorAll(`[data-action="task"][data-id="${id}"]`).forEach(x => x.setAttribute('aria-checked', 'false')); } });
    },
    'om-pick': (b, id) => { S.omPick.has(id) ? S.omPick.delete(id) : S.omPick.add(id); b.setAttribute('aria-checked', String(S.omPick.has(id))); const n = b.closest('.om-pn')?.querySelector('.om-pick-n'); if (n) n.textContent = `${S.omPick.size} von 3`; },
    'om-sub': (b, id) => { S.omSub.has(id) ? S.omSub.delete(id) : S.omSub.add(id); b.setAttribute('aria-checked', String(S.omSub.has(id))); },
    'om-dec': (b, id) => {
      const n = decideList().length;
      S.omDec = Math.max(0, Math.min(n - 1, S.omDec + Number(id)));
      const pn = b.closest('.om-pn'); if (!pn) return;
      pn.querySelector('.om-pager').outerHTML = pager();
      pn.querySelector('.om-dc').outerHTML = decideCard();
      const f = pn.querySelector(`[data-fk="${b.getAttribute('data-fk')}"]`);
      (f && !f.disabled ? f : pn.querySelector('.om-pager .cs-icon-button:not([disabled])'))?.focus({ preventScroll: true });
    },
    'om-decide': (b, id) => { const x = item(id); decide(id, doneLabel(x, b.textContent.trim())); },
    'om-open': (b, id) => {
      const x = item(id), label = b.textContent.trim();
      if (label === 'Antworten') return toast('Antwort: öffnet Mail mit Entwurf (im Entwurf nicht ausgebaut)', { icon: 'info' });
      if (label === 'Run öffnen') return cs.go('run:r1', b.getAttribute('data-fk'));
      if (topPage()?.classList.contains('cs-page--pushed')) return toast(`${x.kind}: im Entwurf nicht ausgebaut`, { icon: 'info' });
      cs.go(isMail(x) ? `mail:${id}` : `card:${id}`, b.getAttribute('data-fk'));
    },
    'om-later': (b, id) => { back(); setTimeout(() => toast('Auf später gelegt', { icon: 'clock' }), 40); },
    'om-reopen': (b, id) => { S.omDone.delete(id); refreshTop(); updateTabbar(); toast('Wieder offen'); },
    'om-add': (b, ref) => {
      const [xid, pid] = ref.split('/'); const x = item(xid), p = x.props.find(q => q.id === pid);
      S.omAdded.add(pid);
      const li = b.closest('li'); const n = document.createElement('div'); n.innerHTML = propRow(x, p); li.replaceWith(n.firstElementChild);
      appEl.querySelector(`[data-id="prop:${pid}"] .om-added`)?.closest('li')?.setAttribute('tabindex', '-1');
      appEl.querySelector(`[data-id="prop:${pid}"]`)?.focus({ preventScroll: true });
      toast(p.done, { action: 'Widerrufen', onAction: () => { S.omAdded.delete(pid); refreshTop(); } });
    },
    'om-more': (b, id) => {
      const r = b.closest('li')?.querySelector(`[data-menu="task:${CSS.escape(id)}"]`);
      r?.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true }));
    },
    'om-hint-x': (b, id) => removeRow(`hint:${id}`, () => S.omHint.add(id), () => S.omHint.delete(id), 'Hinweis entfernt'),
    'om-ask': () => toast('In Claude fragen: öffnet einen Chat mit fertigem Prompt (im Entwurf nicht ausgebaut)', { icon: 'info' }),
  };

  return {
    tabs: [
      { id: 'home', label: 'Heute', icon: 'sun' },
      { id: 'mail', label: 'Inbox', icon: 'inbox', badge: () => Math.max(0, unreadCount()) },
      { id: 'tasks', label: 'Aufgaben', icon: 'checkCircle' },
      { id: 'fokus', label: 'Fokus', icon: 'target' },
      { id: 'agents', label: 'Agents', icon: 'omBot', badge: () => open().filter(x => x.agent && !S.read.has(x.id)).length - 2 },
    ],
    /* Omni hat heute keinen Mehr-Tab: Mehr-Sheet über den Profilknopf */
    moreTab: false,
    more: [
      { icon: 'calendar', label: 'Kalender' }, { icon: 'users', label: 'Familie' }, { icon: 'listChecks', label: 'Listen' }, { icon: 'archive', label: 'Archiv' },
      { icon: 'repeat', label: 'Routinen' }, { icon: 'bell', label: 'Momente' }, { icon: 'sliders', label: 'Einstellungen' }, { icon: 'help', label: 'Hilfe' },
    ],
    routes: {
      mail: id => INBOX.some(x => x.id === id && x.kind === 'Mail'),
      card: id => INBOX.some(x => x.id === id && x.kind !== 'Mail'),
      day: id => id === 'heute',
      run: id => RUNS.some(r => r.id === id),
      agent: id => Object.values(AGENTS).some(a => a.id === id),
    },
    /* Runde 9 Phase C: Knopf neben der schwebenden Leiste; Omni hat keine Suche, darum „In Claude fragen“ (D und E) */
    bar: { search: { icon: 'omChat', label: 'In Claude fragen', action: 'om-ask' }, fab: { icon: 'omChat', label: 'In Claude fragen', action: 'om-ask' } },
    roots, details, suggest, menus, swipes, actions,
    /* Für andere Apps und das Kit */
    api: { inbox, tasks, inboxRow, taskRow, runRow, weekbar, timeline },
  };
};
