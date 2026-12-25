// Content of the showcase. Every screenshot comes from a local run with demo or invented data;
// the views per app (desktop, tablet, phone) come from views.js (tools/views.py).
(() => {
// Apps with their own icon in icons/<id>.svg (copied from the app repos' pwa/icon.svg)
const LOGOS = new Set(['omni', 'zuhause', 'ferien', 'cook', 'fit', 'read', 'chat', 'finance', 'paper', 'haus', 'sticker', 'color', 'listen', 'baustelle', 'sandburg', 'garage', 'pizzeria', 'rettungsinsel', 'console', 'directory', 'memory', 'designsystem']);
const A = (id, name, color, icon, pitch, extra = {}) => ({ id, name, color, icon, pitch, logo: LOGOS.has(id) ? `icons/${id}.svg` : null, features: [], tags: [], shots: [], ...extra });

window.CASTILLO = {
  ...window.CASTILLO_PLATFORM,
  stats: [
    { n: '20', from: 'apps', label: 'Apps und Spiele', color: '#f2a93b' },
    { n: '6058', label: 'Commits in acht Wochen', color: '#4f8df5' },
    { n: '1', label: 'Mini-PC zu Hause', color: '#e8603c' },
  ],
  // Recent changes, newest first; each links to its app
  news: [
    { date: '25.12.', app: 'garage', text: 'Garage hat eine neue Grafik: Lack und Chrom spiegeln, auf der Insel wächst Gras, und in der Waschanlage nehmen die Bürsten den Schaum mit.' },
    { date: '24.12.', app: 'pizzeria', text: 'Pizzeria hat eine neue Grafik: Teig, Käse und Glut sehen aus wie echt, und das Restaurant steht auf einer gepflasterten Piazza.' },
    { date: '24.12.', app: 'rettungsinsel', text: 'Neues Spiel: Auf der Rettungsinsel warten acht Einsätze, vom Waldbrand bis zur Kuh, die den Verkehr aufhält.' },
    { date: '24.12.', app: 'baustelle', text: 'Baustelle hat eine neue Grafik: echte Wiesen, Häuser mit Ziegeldächern und eine Stadt, die nachts leuchtet.' },
    { date: '24.12.', app: 'color', text: 'Color hat fünf neue Themen, von Robotern bis Drachen. Alle älteren Figuren sind neu gezeichnet, und die Anleitungen beginnen jetzt unten am Boden.' },
    { date: '23.12.', app: 'finance', text: 'Finance zeigt, welche Firmen in den Fonds stecken und was eine Krise wie 2008 heute kosten würde.' },
    { date: '23.12.', app: 'console', text: 'Nach einem Alarm legt ein Agent einen Reparaturplan vor. Jeder Schritt wartet auf die Freigabe.' },
    { date: '22.12.', app: 'designsystem', text: 'Neue Bausteine für die Arbeit mit KI: Arbeitsplan, Freigabe und Änderungsliste.' }
  ],
  // Silent loops, in this order (clips/<clip>.mp4 with clips/<clip>.webp as its still)
  films: [
    { app: 'rettungsinsel', clip: 'rettungsinsel-loeschen', wide: true, text: 'Solange das Kind den Knopf hält, löscht die Feuerwehr das Dach.' },
    { app: 'pizzeria', clip: 'pizzeria-ofen', wide: true, text: 'Die Seite zum Feuer bräunt zuerst, also dreht das Kind die Pizza.' },
    { app: 'designsystem', clip: 'designsystem-aussehen', dusk: [3.9, 7.1], text: 'Ein Tipp auf eine Farbe, und die ganze Seite wechselt mit, hell wie dunkel.' },
    { app: 'garage', clip: 'garage-island', wide: true, text: 'Das Feuerwehrauto fährt über die Insel und löscht das brennende Haus.' },
    { app: 'baustelle', clip: 'baustelle-dig', wide: true, text: 'Der Bagger füllt den Kipplaster. Ist er voll, fährt er los.' },
    { app: 'pizzeria', clip: 'pizzeria-markt', wide: true, text: 'Auf dem Markt zahlen die Kinder mit Münzen und bekommen Rückgeld.' },
  ],
  design: {
    lead: 'Fast alle Apps bestehen aus denselben Bausteinen. Pro App ändern sich nur Farbe, Zeichen und Rundung.',
    url: 'https://platform-upstream.github.io/app-foundation/',
    figures: [{ n: '49', label: 'Komponenten' }, { n: '515', label: 'Regeln' }, { n: '16', label: 'Apps damit' }],
    app: A('designsystem', 'Design System', '#1f6feb', 'brush', 'Komponenten, Farben, Abstände und Regeln an einem Ort, für Menschen und für KI-Agenten. Jedes Beispiel auf der Seite ist die echte Komponente und lässt sich bedienen.', {
      who: 'Öffentlich, auf Englisch, zum Ausprobieren',
      features: ['Eine Farbe wählen, und die ganze Seite trägt sie, hell und dunkel', '515 Regeln, was man mit einem Baustein tut und was nicht', '16 Apps bauen darauf auf'],
      tags: ['React', 'CSS', 'Playwright', 'Axe'] }),
    apps: ['zuhause', 'cook', 'finance', 'read', 'ferien', 'sticker'],
    screens: {
      zuhause: { title: 'Heute', ring: 62, kicker: 'Erledigt', big: '5 von 8', bars: [40, 70, 55, 90, 65, 80, 62], seg: ['Heute', 'Woche', 'Alle'], rows: [['Müll rausstellen', '18:00'], ['Pflanzen giessen', 'heute'], ['Wäsche falten', 'offen']], go: 'Aufgabe hinzufügen' },
      cook: { title: 'Einkauf', ring: 85, kicker: 'Auf der Liste', big: '12 Artikel', bars: [55, 35, 60, 45, 75, 50, 85], seg: ['Liste', 'Vorrat', 'Rezepte'], rows: [['Tomaten', '6 Stück'], ['Mozzarella', '2'], ['Basilikum', '1 Topf']], go: 'Zum Laden' },
      finance: { title: 'Übersicht', ring: 71, kicker: 'Gespart im Monat', big: '+640', bars: [30, 45, 40, 58, 52, 70, 82], seg: ['Monat', 'Jahr', 'Alles'], rows: [['Lebensmittel', '−84.20'], ['Lohn', '+4’200'], ['Strom', '−96.00']], go: 'Buchungen ansehen' },
      read: { title: 'Heute', ring: 48, kicker: 'Tagesausgabe', big: '9 Artikel', bars: [60, 50, 72, 44, 66, 58, 76], seg: ['Heute', 'Später', 'Themen'], rows: [['Wie Bienen zählen', '4 Min.'], ['Neue Nachtzüge', '6 Min.'], ['Brot ohne Kneten', '3 Min.']], go: 'Weiterlesen' },
      ferien: { title: 'Ferien', ring: 40, kicker: 'Noch frei', big: '11 Tage', bars: [90, 84, 78, 60, 52, 48, 40], seg: ['Jahr', 'Reisen', 'Ideen'], rows: [['Hütte am See', '5 Tage'], ['Brückentag', '1 Tag'], ['Skiwoche', '5 Tage']], go: 'Reise planen' },
      sticker: { title: 'Album', ring: 58, kicker: 'Eingeklebt', big: '23 von 40', bars: [20, 32, 38, 50, 55, 66, 74], seg: ['Seiten', 'Sticker', 'Druck'], rows: [['Am Strand', '8 / 12'], ['Im Wald', '9 / 14'], ['Auf dem Markt', '6 / 14']], go: 'Seite öffnen' },
    },
  },
  groups: [
    { id: 'planen', nav: 'Planen', kicker: 'Für jeden Tag', title: 'Woche, Haushalt, Ferien',
      sub: 'Was die Familie erledigen muss und wann sie frei hat. Alle Apps sind fürs Handy gebaut und laufen auch auf dem iPad und als App auf dem Home-Bildschirm.', apps: [
      A('omni', 'Omni', '#e9a114', 'mail', 'Mails, Aufgaben und Wochenplanung in einer App. Wichtige Mails kommen mit Zusammenfassung und Antwortentwurf, und für die Ziele der Woche bereitet ein Agent den nächsten Schritt vor.', {
        who: 'Persönlicher Assistent',
        features: ['Eine Inbox für Mails und für Hinweise aus Finance und Paper', 'Antwortentwürfe, die nie von selbst verschickt werden', 'Bis zu drei Fokus-Aufgaben pro Woche, für die ein Agent vorarbeitet', 'Aufgaben mit Listen, Fälligkeit, Wiederholung und Unteraufgaben', 'Fragen der Agenten lassen sich mit einem Tipp beantworten', 'Jede Aktion eines Agenten kann rückgängig gemacht werden', 'Notizen für die Agenten, auf Wunsch zu einer einzelnen Aufgabe'],
        tags: ['Go', 'SQLite', 'React', 'MCP'] }),
      A('zuhause', 'Zuhause', '#b4532d', 'check', 'Die Aufgaben und Routinen der Familie mit Abwechseln, gemeinsamer Einkaufsliste und Erinnerungen per Mail.', {
        who: 'Für die ganze Familie',
        features: ['Schnelleingabe als Satz: „Müll raus jeden Di @Sabine“', 'Rhythmen nach Kalender oder ab der letzten Erledigung, mit Saisons und Pausen', 'Aufgaben im Wechsel oder offen für alle mit „Mach ich“', 'Gemeinsame Einkaufsliste mit Cook, mit „Oft gekauft“', 'Geburtstage mit Vorlauf und Kalender-Abo für das Handy', 'Mitteilungen aufs iPhone und Erfassen per Siri'],
        tags: ['Go', 'SQLite', 'React', 'Web Push'] }),
      A('ferien', 'Ferien', '#0f766e', 'sun', 'Zählt die Ferientage beider Eltern, findet Brückentage und plant jede Reise mit Packliste, Tagesplan und Budget.', {
        who: 'Für die ganze Familie',
        features: ['Brückentage, auch für beide Eltern gemeinsam', 'Ferienkonto pro Person und Jahr, Feiertage und Wochenenden zählen nicht', 'Jede Reise mit Tagesplan, Packliste, To-dos und Ausgaben', 'Jahreskalender mit Reisen, Feiertagen und Schulferien', 'Ein Reiseführer für den Zielort, geschrieben von einem Sprachmodell'],
        tags: ['Go', 'SQLite', 'React', 'SearXNG'] }),
    ] },

    { id: 'essen', nav: 'Essen', kicker: 'Küche und Bewegung', title: 'Essen und Bewegung',
      sub: 'Was im Vorrat ist, was gekocht wird und wie viel man sich bewegt.', apps: [
      A('cook', 'Cook', '#2a5a44', 'cook', 'Einkaufsliste, Vorräte und Rezepte für die Familie. Was gekocht wird, geht vom Vorrat ab, und was für ein Rezept fehlt, landet auf der Liste.', {
        who: 'Küche',
        features: ['Ein Foto vom Kühlschrank wird zu einer Liste von Lebensmitteln', 'Die Einkaufsliste ordnet jeden Artikel einem Ladenbereich zu', 'Rezepte rechnen die Zutaten auf die Zahl der Portionen um', 'Vorräte nach Kühlschrank, Schrank und Tiefkühler, mit Haltbarkeit', 'Vorlieben pro Person fliessen in die Rezeptvorschläge ein'],
        tags: ['Go', 'SQLite', 'React', 'Vision-Modell'] }),
      A('fit', 'Fit', '#a3c41c', 'fit', 'Tagesziele, Mahlzeiten und Gewicht in einer App. XP, Level und Serien belohnen jeden Tag, an dem die Ziele erreicht werden.', {
        who: 'Training und Ernährung',
        features: ['Tages-Check mit drei Ja-Nein-Fragen', 'Mahlzeiten mit einem Tipp aus Vorlagen, mit Kalorien und Protein', 'Gewicht gegen eine Planlinie bis zum Ziel', 'Schritte und Schlaf kommen aus Apple Health', 'Belohnungen, die man sich selbst für Etappenziele setzt'],
        tags: ['Go', 'SQLite', 'React', 'Apple Health'] }),
    ] },

    { id: 'lesen', nav: 'Lesen', kicker: 'Wissen', title: 'Lesen und Fragen',
      sub: 'Die Nachrichten des Tages in Kurzfassung und ein KI-Chat für alle in der Familie.', apps: [
      A('read', 'Read', '#b34d14', 'read', 'Eine Tagesausgabe mit höchstens zwölf Artikeln aus selbst gewählten Quellen, jeder mit einer Kurzfassung. Gespeicherte Links landen in einer durchsuchbaren Bibliothek.', {
        who: 'Nachrichten und Links',
        features: ['Berichten mehrere Quellen über dasselbe, wird daraus ein Artikel', 'Kurzfassung in einem Satz und drei Punkten, in der Sprache des Artikels', 'Suche im Volltext, nach Bedeutung oder als Frage in eigenen Worten', 'Leseliste für später und Bibliothek nach Themen', 'Suche über alle gespeicherten Links und Artikel'],
        tags: ['Go', 'SQLite FTS5', 'React', 'Embeddings'] }),
      A('chat', 'Chat', '#466387', 'chat', 'Ein KI-Chat für die Familie mit Websuche, Dateianhängen und einem Canvas zum Weiterbearbeiten. Jede Person sieht nur ihre eigenen Unterhaltungen.', {
        who: 'KI-Chat',
        features: ['Antworten laufen auf dem Server weiter, auch wenn das Handy schläft', 'Canvas neben dem Chat zum Bearbeiten und Herunterladen', 'Websuche über die eigene Suchmaschine, Quellen nummeriert', 'Anhänge als Foto, PDF, Word, PowerPoint oder Code', 'Tabellen, Formeln und Diagramme in der Antwort'],
        tags: ['Go', 'React', 'SearXNG'] }),
    ] },

    { id: 'geld', nav: 'Geld', kicker: 'Haushalt', title: 'Geld und Papierkram',
      scene: { kind: 'geld', app: 'finance', title: 'Was am Ende bleibt', steps: ['Oben die Einnahmen. Stufe für Stufe geht weg, was ausgegeben wurde.', 'So steht es auf der Startseite, mit einem Tipp geht es zu den Buchungen.'] },
      sub: 'Kontoauszüge, Belege, Verträge und Steuern. Beide Apps lesen die Unterlagen selbst und fragen nur nach, wenn etwas unklar ist.', apps: [
      A('finance', 'Finance', '#1f6feb', 'wallet', 'Das Haushaltsbuch für Konten in mehreren Währungen: Buchungen, Ausgaben, Depot, Steuern und eine Prognose über 35 Jahre.', {
        who: 'Haushalt',
        features: ['Eine Treppe von den Einnahmen bis zum Gesparten, jede Stufe öffnet ihre Buchungen', 'Durchschau: welche Firmen, Länder und Branchen in den Fonds stecken', 'Frühere Börsenkrisen, umgerechnet auf das heutige Depot', 'Prognose mit Bandbreite statt einer einzelnen Linie', 'Bankdaten kommen täglich per Abruf oder als Datei, jeder Import lässt sich zurücknehmen', 'Steuerjahr mit Prognose', 'Abos werden an ihrem Rhythmus erkannt'],
        tags: ['Go', 'SQLite', 'React', 'ECharts'] }),
      A('paper', 'Paper', '#d9381e', 'paper', 'Liest jedes Dokument in der Ablage, erkennt Absender, Beträge und Fristen und schlägt Ordner und Dateinamen vor. Verschoben wird erst, wenn man zustimmt.', {
        who: 'Dokumente der Familie',
        features: ['Meldet Preiserhöhungen, fehlende Rechnungen und ablaufende Garantien', 'Suche als Satz: „Rechnungen über 100 dieses Jahr“', 'Mappen wie „Steuern 2025“ sammeln die passenden Papiere und melden, was fehlt', 'Verträge mit Kündigungsfrist und Erinnerung vorher', 'Ausweise und Karten mit Ablaufdatum', 'Scannen mit dem Handy, jede Person hat ihre eigene Ablage'],
        tags: ['Go', 'SQLite', 'Embeddings', 'Google Drive'] }),
    ] },

    { id: 'daheim', nav: 'Haus', kicker: 'Haus und Erinnerungen', title: 'Das Haus und das Album',
      scene: { kind: 'haus', app: 'haus', title: 'Das Haus, bis hinter die Wand', steps: ['Von oben ist es ein Grundriss: jeder Raum mit Möbeln, Lampen und Steckdosen.', 'Gekippt wird er zum 3D-Modell, einmal rundherum.', 'Dann werden die Wände durchsichtig, und jede Leitung ist zu sehen.'] },
      sub: 'Wie das Haus verkabelt ist und was die Familie in den Ferien erlebt hat. Gezeigt wird hier ein erfundenes Haus und ein Album mit Beispielbildern.', apps: [
      A('haus', 'Haus', '#b4561c', 'house', 'Das eigene Haus als Modell auf dem iPhone: Grundriss, 3D-Ansicht und Schaltschrank, und zu jeder Lampe und Steckdose der Weg bis zur Sicherung.', {
        who: 'Haus und Technik',
        features: ['3D-Modell mit Möbeln, Leitungen in den Wänden und einem Bautagebuch als Film', '„Was fällt aus?“ zeigt, was hinter einer Sicherung hängt', 'Live-Daten aus Home Assistant: Solarstrom, Verbrauch, Lampen und Rollläden im Modell, auch im Rückblick', 'Grundriss beider Geschosse mit Lampen, Steckdosen, Rollläden und Heizkreisen', 'Schaltschrank mit jedem Modul, offen oder geschlossen, Suche nach Kreis oder Raum', 'Zu jedem Element Aktor, Kanal, Klemme, Gruppenadresse und Taster'],
        tags: ['Go', 'SQLite', 'React', 'Three.js', 'KNX', 'Home Assistant'] }),
      A('sticker', 'Sticker', '#a63d6b', 'album', 'Ein Stickeralbum aus den eigenen Ferienfotos, wie ein Wimmelbuch: Auf jeder Seite fehlen Figuren, und die Kinder kleben den passenden Sticker in die Lücke.', {
        who: 'Für die Kinder',
        features: ['Lücke antippen, die App schneidet die Figur aus und macht daraus einen Sticker', 'Personen aus anderen Fotos in eine Seite einsetzen', 'Druckprüfung und PDFs für Heft und Stickerbögen mit Schnittlinie', 'Seiten im Stil eines gedruckten Wimmelbuchs oder als Comic', 'Sticker als Ausschnitt, entlang des Motivs oder mit weissem Rand', 'Fotos aus einem geteilten iCloud-Album holen'],
        tags: ['Go', 'SQLite', 'React', 'rembg', 'Bildmodell'] }),
    ] },

    { id: 'kinder', nav: 'Kinder', kicker: 'Für die Kinder', title: 'Malen und Hören',
      sub: 'Zwei Apps, die Kinder selbst bedienen. Gemalt wird auf echtem Papier, gehört wird nur, was die Eltern freigegeben haben.', apps: [
      A('color', "Color", '#e0362c', 'brush', "Zeichenanleitungen für Kinder von 3 bis 7: Jedes Bild entsteht Schritt für Schritt aus einfachen Formen, gezeichnet wird mit Stiften auf Papier.", {
        who: "Für Kinder von 3 bis 7",
        features: ["33 Themen mit 776 Motiven, viele davon in einer leichten und einer schweren Fassung", "Die Anleitung beginnt unten am Boden und baut das Bild nach oben auf, so wie Kinder malen", "Vor dem ersten Schritt stehen alle nötigen Stifte bereit", "Ausmalbilder zum Drucken mit Farbhilfe", "109 grosse Szenen für A4 quer, bunt oder zum Ausmalen", "Malbuch als PDF: viele Bilder auf einmal drucken", "Mal-Würfel und Missionen als Ideen", "Zwei Stufen: klein (3–4 Jahre) und gross (5–7 Jahre)"],
        tags: ["Go", "SQLite", "React"] }),
      A('listen', 'Listen', '#244e43', 'music', 'Ein Musik- und Hörspielplayer für Kinder. Sie hören nur, was die Eltern vorher freigegeben haben, ohne freie Suche in Spotify.', {
        who: 'Kinder hören, Eltern geben frei',
        features: ['„Weiterhören“ merkt sich Kapitel und Stelle', 'Lieblinge, eigene Playlists und Wünsche an die Eltern', 'Schlaf-Timer, der die Musik langsam leiser macht', 'Hörspiele, Hörbücher und Wissen getrennt von der Musik', 'Neuerscheinungen freigegebener Künstler landen bei den Eltern'],
        tags: ['Go', 'SQLite', 'React', 'Spotify'] }),
    ] },

    { id: 'spiele', nav: 'Spiele', kicker: 'Spielen', title: 'Die Spiele',
      scene: { kind: 'fest', app: 'sandburg', title: 'Tippe in den Himmel', steps: ['Steht die Sandburg, wird gefeiert. Jeder Tipp ist eine Rakete.'] },
      sub: 'Fünf selbst gebaute Spiele ohne Werbung, ohne Käufe und ohne Verlieren, gespielt auf dem iPad und dem iPhone.', games: [
      A('rettungsinsel', 'Rettungsinsel', '#d3170f', 'car', 'Acht Einsätze auf einer Spielzeuginsel in 3D. Das Kind wählt Fahrzeug, Team und Werkzeug, fährt zum Einsatzort und hilft.', {
        who: 'iPhone und iPad',
        feature: true,
        features: ['Waldbrand, Seenot, Unfall, Verfolgungsjagd, Bergrettung und eine Katze, die nicht mehr vom Baum kommt', 'Feuerwehr, Polizei, Rettungswagen, Hubschrauber und Boot; auch freies Herumfahren ohne Einsatz geht', 'Passt eine Wahl nicht, sagt die Leitstelle, warum: „Das Boot kommt nicht in den Wald.“', 'Alle Ansagen sind gesprochen, und jeder geschaffte Einsatz gibt einen Stern'],
        tags: ['Go', 'SQLite', 'Three.js'] }),
      A('baustelle', "Baustelle XXL", '#f5b700', 'crane', "Eine Stadt bauen mit Bagger, Kran und Betonmischer. Ein grosser Knopf macht immer den nächsten Arbeitsschritt.", {
        who: "iPhone und iPad",
        feature: true,
        features: ["Bagger, Kipplaster, Planierraupe, Betonmischer und Abrissbirne", "Gruben ausheben, Fundamente giessen, Ziegel mit dem Kran heben", "24 Gebäude, freigeschaltet über Sterne, dazu Strassen, Strom und Wasser", "Stufe klein: der Polier plant; Stufe gross: eigene Häuser und Aufträge"],
        tags: ["Go", "SQLite", "Three.js"] }),
      A('sandburg', "Sandburg", '#e6a95c', 'castle', "Sandburgen bauen an einem 3D-Strand, bis die Flut kommt. Danach wird gefeiert, mit Feuerwerk über der Burg.", {
        who: "iPhone und iPad",
        feature: true,
        features: ["Sand häufen, glätten, graben und giessen, Türme mit Förmchen", "Mauern schliessen sich von selbst, dazu Tor, Bergfried, Brunnen und Windmühle", "Kanäle graben, in die das Meer läuft", "Fundstücke und ein versteckter Schatz im Sand"],
        tags: ["Go", "SQLite", "Three.js"] }),
      A('garage', "Garage", '#0ea5e9', 'car', "Fahrzeuge aus Teilen bauen, über eine Insel fahren und danach in der Waschanlage putzen.", {
        who: "iPhone und iPad",
        feature: true,
        features: ["Ungewöhnliche Kombinationen fahren auch, etwa ein Feuerwehr-Traktor", "58 kleine Aufgaben auf der Insel", "Waschanlage: Der Schlamm geht dort weg, wo der Finger reibt", "Kein Verlieren, keine Zeitlimits, gesprochene Sätze statt Text"],
        tags: ["Go", "SQLite", "react-three-fiber"] }),
      A('pizzeria', 'Pizzeria', '#d8402f', 'pizza', 'Mit Koch Luigi Pizza, Pasta, Al Forno und vom Grill kochen und damit das eigene Restaurant einrichten. Stammgäste bestellen, und Luigi vergibt bis zu drei Sterne.', {
        who: 'iPhone und iPad',
        feature: true,
        features: ['Teig kneten und in die Luft werfen, von Hand belegen und im Holzofen drehen', 'Auf dem Markt nach Zettel einkaufen und mit Münzen bezahlen', 'Acht Stammgäste mit eigenen Wünschen und 40 Stickern zum Sammeln', 'Luigi und die Gäste sprechen, mit 2987 Aufnahmen'],
        tags: ['Go', 'SQLite', 'Three.js'] }),
    ] },

    { id: 'betrieb', nav: 'Betrieb', kicker: 'Für den Betrieb', title: 'Betrieb und Agenten', count: '2 Apps, 3 Dienste',
      sub: 'Was läuft, wer was darf und womit die KI-Agenten arbeiten.', apps: [
      A('console', 'Console', '#2c5be0', 'console', 'Zeigt, was auf dem Server läuft: Apps, Jobs, Updates und die Konfiguration des Hosts. Updates und Konfiguration lassen sich von hier aus anwenden.', {
        who: 'Für den Betrieb',
        features: ['Reparaturpläne nach einem Alarm, jeder Schritt wartet auf die Freigabe', 'Der Update-Zug: was automatisch aktualisiert wurde und wo ein Mensch entscheiden muss', 'CI-Läufe mit Pipeline und Logs, Suche mit Ctrl K', 'Status aller Apps, Vorfälle und laufende Jobs', 'Host-Konfiguration mit Vergleich und Knopf zum Anwenden'],
        tags: ['Go', 'React', 'Argo Workflows', 'Kubernetes'] }),
      A('directory', 'Directory', '#c2185b', 'users', 'Verwaltet Personen, Familien und Freigaben. Jede App fragt hier, wer angemeldet ist und was diese Person öffnen darf.', {
        who: 'Identität für alle Apps',
        features: ['Eine Matrix aller Personen gegen alle Apps', 'Freigaben pro App, auf Wunsch befristet', 'Liste aller Adressen, die von aussen erreichbar sind, mit Warnungen', 'Rollen: Besitzer, Familie, Gäste und Kinderprofile ohne eigenes Login', 'Gleicht die Gruppen der Zugangskontrolle selbst ab'],
        tags: ['Go', 'SQLite', 'React', 'Cloudflare Access'] }),
      A('memory', 'Memory', '#6b3fa0', 'brain', 'Speichert Vorlieben und Notizen für alle Apps. Jede App liest und schreibt nur ihren eigenen Bereich, geteilt wird nur ausdrücklich.', {
        who: 'Dienst ohne Oberfläche', service: true,
        features: ['Vorlieben zu Essen, Lesen und Personen an einem Ort', 'KI-Agenten lesen und schreiben über MCP, eine offene Schnittstelle für KI-Werkzeuge; jeder Lauf ist umkehrbar', 'Volltextsuche über die erlaubten Notizen', 'Apps arbeiten weiter, wenn der Dienst kurz fehlt'],
        tags: ['Go', 'SQLite FTS5', 'MCP'] }),
      A('browser', 'Browser', '#ea580c', 'browser', 'Ein Firefox, den KI-Agenten fernsteuern: Seiten öffnen, Formulare ausfüllen und Screenshots machen.', {
        who: 'Werkzeug für Agenten', service: true,
        features: ['Erreichbar über den gemeinsamen MCP-Endpunkt', 'Nur mit Anmeldung und nur für freigegebene Werkzeuge'],
        tags: ['Python', 'Camoufox', 'MCP'] }),
      A('bot', 'Plattform-Bot', '#e8603c', 'bot', 'Arbeitet im Gruppenchat und auf GitHub mit. Er beantwortet Fragen zu Code und Checks und legt Entscheide als Pull Request an. Übernehmen darf er sie nicht.', {
        who: 'Im Chat und auf GitHub', service: true,
        features: ['Liest Code, Issues, Pull Requests und Checks', 'Schlägt Änderungen als Entwurf vor', 'Übergibt Releases, Deploys und Rollbacks an die CI', 'Hat er fremde Inhalte gelesen, braucht jede weitere Aktion eine Bestätigung'],
        tags: ['Go', 'SQLite', 'Telegram', 'GitHub'] }),
    ] },
  ],
};

// Every app gets its views when there are any (views.js).
window.CASTILLO.groups.forEach((g) => [...(g.apps || []), ...(g.games || []), ...(g.tiles || [])].forEach((a) => { const v = window.CASTILLO_VIEWS?.[a.id]; if (v?.length) a.views = v; }));
})();
