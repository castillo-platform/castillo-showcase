// Invented apps, releases and commits for the "Was ist neu" draft. Nothing here is real data.

export type AppId = 'touren' | 'vorrat' | 'fotobuch';
export type Visual = 'elevation' | 'offline' | 'fill' | 'album' | 'stack' | 'share' | 'photos' | 'expiry';

export interface Feature {
  icon: string;
  title: string;
  text: string;
  visual?: Visual;
  /** Hashes of the commits this line comes from (shown in "So entsteht der Text"). */
  from?: string[];
}

export interface Release {
  id: string;
  /** "Version 2.14" or "Woche 51" (castillo apps deliver every push: one note per week). */
  label: string;
  date: string;
  title: string;
  features: Feature[];
  fixes: string[];
  /** A before/after pair for the lead feature (history page). */
  beforeAfter?: 'fill';
}

export interface AppDef {
  id: AppId;
  name: string;
  icon: string;
  tabs: [{ id: 'home'; label: string; icon: string }, { id: 'list'; label: string; icon: string }];
  releases: Release[];
}

export const APPS: Record<AppId, AppDef> = {
  touren: {
    id: 'touren',
    name: 'Touren',
    icon: 'mountain',
    tabs: [{ id: 'home', label: 'Heute', icon: 'sun' }, { id: 'list', label: 'Touren', icon: 'route' }],
    releases: [
      {
        id: 't214', label: 'Version 2.14', date: '18. Dezember',
        title: 'Höhenprofil beim Planen und Karten fürs Funkloch',
        features: [
          { icon: 'mountain', title: 'Höhenprofil beim Planen', text: 'Während du die Route zeichnest, siehst du darunter Aufstieg, Abstieg und das Profil. Ein Tipp aufs Profil zeigt die Stelle auf der Karte.', visual: 'elevation', from: ['4e1a9c2', '9b07d13'] },
          { icon: 'download', title: 'Karten fürs Funkloch', text: 'Lade die Karte einer Tour vorab aufs Handy und sieh vorher, wie viel Platz sie braucht.', visual: 'offline', from: ['c3f5e80', '17ad4b9'] },
          { icon: 'cloudLightning', title: 'Gewitterwarnung am Tourtag', text: 'Ist für den Tag einer geplanten Tour ein Gewitter angesagt, meldet sich Touren um 7:00.', from: ['e6b2f41'] },
          { icon: 'zap', title: 'Schnellerer Start', text: 'Die Startseite ist nach 0.4 statt 1.2 Sekunden da, schon geöffnete Karten laden sofort.', from: ['5d90a17', 'f08c3e2'] },
        ],
        fixes: [
          'Die Gehzeit rechnet im Abstieg mit 500 statt 300 Höhenmetern pro Stunde',
          'Wegpunkte verschiebst du jetzt mit langem Drücken statt mit Doppeltipp',
          'Hochkant-Fotos stehen wieder aufrecht',
          'GPX-Dateien mit Routen statt Tracks lassen sich öffnen',
          'VoiceOver liest die Kartenknöpfe vor',
        ],
      },
      {
        id: 't213', label: 'Version 2.13', date: '4. Dezember',
        title: 'Touren teilen',
        features: [
          { icon: 'share', title: 'Tour per Link teilen', text: 'Wer den Link öffnet, sieht Route, Profil und Treffpunkt ohne Anmeldung.', visual: 'share' },
          { icon: 'users', title: 'Mitwandernde eintragen', text: 'Wer mitkommt, sieht Abfahrt und Treffpunkt in der eigenen App.' },
        ],
        fixes: ['Die Suche findet Touren auch über den Startort', 'Kilometer runden auf eine Stelle statt auf zwei'],
      },
      {
        id: 't212', label: 'Version 2.12', date: '20. November',
        title: 'Fotos an ihrem Ort',
        features: [
          { icon: 'image', title: 'Fotos auf der Route', text: 'Fotos einer Tour liegen als Punkte dort auf der Karte, wo du sie gemacht hast.', visual: 'photos' },
        ],
        fixes: ['Lange Tournamen werden nicht mehr abgeschnitten', 'Die Karte bleibt bedienbar, während das Höhenmodell lädt', 'Abmelden löscht auch die Offline-Daten'],
      },
    ],
  },
  vorrat: {
    id: 'vorrat',
    name: 'Vorrat',
    icon: 'basket',
    tabs: [{ id: 'home', label: 'Heute', icon: 'sun' }, { id: 'list', label: 'Vorrat', icon: 'archive' }],
    releases: [
      {
        id: 'v31', label: 'Version 0.31', date: '17. Dezember',
        title: 'Füllstand statt Ja oder Nein',
        beforeAfter: 'fill',
        features: [
          { icon: 'scale', title: 'Füllstand pro Vorrat', text: 'Mehl, Reis und Öl zeigen, wie viel noch da ist, zum Beispiel 1.2 von 2 kg.', visual: 'fill' },
          { icon: 'cart', title: 'Automatische Einkaufsliste', text: 'Fällt ein Vorrat unter ein Viertel, steht er auf der Liste.' },
          { icon: 'users', title: 'Gemeinsam einkaufen', text: 'Was jemand im Laden abhakt, verschwindet bei allen anderen sofort.' },
        ],
        fixes: ['Mengen mit Komma werden richtig gelesen', 'Der Scanner erkennt auch kleine Strichcodes', 'Leere Kategorien verschwinden aus der Liste'],
      },
      {
        id: 'v30', label: 'Version 0.30', date: '2. Dezember',
        title: 'Ablaufdaten',
        features: [
          { icon: 'calendar', title: 'Ablaufdatum beim Einräumen', text: 'Tipp das Datum vom Etikett ab. Vorrat meldet sich drei Tage vorher.', visual: 'expiry' },
        ],
        fixes: ['Fotos von Etiketten werden kleiner gespeichert'],
      },
    ],
  },
  fotobuch: {
    id: 'fotobuch',
    name: 'Fotobuch',
    icon: 'image',
    tabs: [{ id: 'home', label: 'Start', icon: 'house' }, { id: 'list', label: 'Alben', icon: 'book' }],
    releases: [
      {
        id: 'f51', label: 'Woche 51', date: '14. bis 18. Dezember',
        title: 'Alben gemeinsam füllen',
        features: [
          { icon: 'users', title: 'Gemeinsame Alben', text: 'Lade die Familie per Link ein. Alle legen ihre Fotos ins selbe Album, an jedem Bild stehen die Initialen.', visual: 'album', from: ['a71c0d3', '2be9f54', '8c4d1aa'] },
          { icon: 'layers', title: 'Serienbilder als Stapel', text: 'Fast gleiche Fotos aus derselben Minute liegen als ein Stapel, das schärfste oben.', visual: 'stack', from: ['d5e2b07', '61fa9c8'] },
          { icon: 'book', title: 'Album als Fotobuch-PDF', text: 'Aus einem Album wird ein druckfertiges PDF im A4-Querformat mit 24 bis 60 Seiten.', from: ['0e3b7f6'] },
        ],
        fixes: ['Videos vom iPhone haben wieder Ton', 'Das Aufnahmedatum kommt auch aus WhatsApp-Bildern'],
      },
      {
        id: 'f49', label: 'Woche 49', date: '30. November bis 4. Dezember',
        title: 'Schneller blättern',
        features: [
          { icon: 'zap', title: 'Alben ohne Wartezeit', text: 'Ein Album mit 400 Fotos ist nach einer halben Sekunde offen.' },
        ],
        fixes: ['Querformat-Fotos füllen die Seite', 'Die Suche nach Monat zeigt das richtige Jahr'],
      },
    ],
  },
};

// ------------------------------------------------------------------ English (Touren 2.14 only)
// Shared apps follow the profile language (directory profile: de | en); the pipeline writes both.
export const TOUREN_214_EN: Pick<Release, 'title' | 'features' | 'fixes'> = {
  title: 'Elevation profiles while planning, offline maps',
  features: [
    { icon: 'mountain', title: 'Elevation while planning', text: 'As you draw a route, you see the climb, the descent and the profile below it. Tap the profile to find the spot on the map.', visual: 'elevation' },
    { icon: 'download', title: 'Offline maps', text: 'Save a tour’s map to your phone before you go and see first how much space it needs.', visual: 'offline' },
    { icon: 'cloudLightning', title: 'Storm warning on the day', text: 'If a thunderstorm is forecast on the day of a planned tour, Touren alerts you at 7:00.' },
    { icon: 'zap', title: 'Faster start', text: 'The home screen appears in 0.4 seconds instead of 1.2, and maps you’ve opened before load instantly.' },
  ],
  fixes: [
    'Walking times assume 500 m of descent per hour instead of 300',
    'Move waypoints with a long press instead of a double tap',
    'Portrait photos stand upright again',
    'GPX files that contain routes rather than tracks now open',
    'VoiceOver now reads out the map buttons',
  ],
};

// ------------------------------------------------------------------ Commits ("So entsteht der Text")
export type CommitKind = 'feature' | 'fix' | 'deps' | 'internal';
export interface Commit { hash: string; subject: string; body?: string; kind: CommitKind; to?: string }

export interface TextCase {
  id: string;
  app: AppId;
  label: string;
  range: string;
  /** Deliveries in the range (castillo: every push is one). */
  deliveries: number;
  commits: Commit[];
  /** More commits of the same kinds, not listed. */
  moreCommits?: { count: number; internal: number };
  release: string | null;
  why: string;
}

export const TEXT_CASES: TextCase[] = [
  {
    id: 'touren', app: 'touren', label: 'Touren', range: 'v2.13.2 bis v2.14.0', deliveries: 1, release: 't214',
    why: 'Version 2.14: vier Neuerungen und fünf Korrekturen, Hinweis beim nächsten Öffnen.',
    commits: [
      { hash: '4e1a9c2', kind: 'feature', to: 'Höhenprofil beim Planen', subject: 'Planen: Höhenprofil unter der Route, Auf- und Abstieg live beim Zeichnen', body: 'elevation.ts sampelt die Linie alle 25 m gegen das DGM-Raster (Kacheln z12, LRU 64); Summen mit 3-m-Hysterese. Release: minor' },
      { hash: '9b07d13', kind: 'feature', to: 'Höhenprofil beim Planen', subject: 'Planen: Profil als Spark unter der Karte, Tipp auf das Profil springt zur Stelle' },
      { hash: 'c3f5e80', kind: 'feature', to: 'Karten fürs Funkloch', subject: 'offline: Kartenkacheln je Tour als Paket laden (z10–z15, Cache Storage, Fortschritt im Sheet)', body: 'Release: minor' },
      { hash: '17ad4b9', kind: 'feature', to: 'Karten fürs Funkloch', subject: 'offline: Paketgrösse vorab schätzen, Abbruch löscht den Teil-Download' },
      { hash: 'e6b2f41', kind: 'feature', to: 'Gewitterwarnung am Tourtag', subject: 'Wetter: Gewitterwarnung für den Tourtag aus dem Vorhersagedienst, Push um 07:00' },
      { hash: '5d90a17', kind: 'feature', to: 'Schnellerer Start', subject: 'perf: Startseite liest Touren aus IndexedDB vor dem Netz (TTI 1.2 s → 0.4 s, iPhone 13, 4× CPU)', body: 'Release: patch' },
      { hash: 'f08c3e2', kind: 'feature', to: 'Schnellerer Start', subject: 'server: /api/tiles mit Cache-Control immutable, 304 bei If-None-Match' },
      { hash: 'b2c7e19', kind: 'fix', to: 'Gehzeit', subject: 'fix: Dauer-Schätzung rechnete Abstieg wie Aufstieg (DIN 33466: 300 Hm/h hoch, 500 Hm/h runter)' },
      { hash: '73e0d5a', kind: 'fix', to: 'Wegpunkte', subject: 'Planen: Wegpunkte per Langdruck verschieben statt Doppeltipp' },
      { hash: 'a90f6c4', kind: 'fix', to: 'Fotos', subject: 'fix(photos): EXIF-Orientation beim Upload anwenden, Hochkant-Fotos lagen quer' },
      { hash: '3fd18b7', kind: 'fix', to: 'GPX', subject: "fix: GPX-Import mit <rte> statt <trk> brach mit 'no track' ab" },
      { hash: '0c6a2e8', kind: 'fix', to: 'VoiceOver', subject: 'fix(a11y): Kartenknöpfe mit aria-label für VoiceOver' },
      { hash: '8a41f0d', kind: 'deps', subject: 'Update module github.com/platform-upstream/app-foundation to v1.30.4 (#41)' },
      { hash: 'd7e3b92', kind: 'deps', subject: 'Update non-major (#40)' },
      { hash: '61b9c05', kind: 'deps', subject: 'Update playwright to v1.66.0 (#39)' },
      { hash: 'e5f2a71', kind: 'deps', subject: 'deps: Vite 8.4.4, react-query 5.108.7, pnpm 12.29.0; node:26-alpine neu gepinnt' },
      { hash: '29c8d4f', kind: 'internal', subject: 'AGENTS: Höhenmodell und Kachel-Cache beschrieben' },
      { hash: 'b6a0e37', kind: 'internal', subject: 'test: e2e für Offline-Paket mit gedrosseltem Netz' },
      { hash: '4d7f1c6', kind: 'internal', subject: 'ci: Perf-Budget zählt vorgeladene Chunks mit (170 kB)' },
      { hash: 'f3e9a20', kind: 'internal', subject: 'refactor: map/useRoute in Hooks je Werkzeug aufgeteilt' },
      { hash: '7b2d5e8', kind: 'internal', subject: 'chore: tote Feature-Flags entfernt (elevationBeta, newSheet)' },
    ],
  },
  {
    id: 'vorrat', app: 'vorrat', label: 'Vorrat', range: 'v0.31.1 bis v0.31.2', deliveries: 1, release: null,
    why: 'Version 0.31.2: nur Abhängigkeiten und Tests. Kein Hinweis, kein Punkt, der Stand wird nur vermerkt.',
    commits: [
      { hash: '1f4c9a0', kind: 'deps', subject: 'Update module golang.org/x/net to v0.65.0 [SECURITY] (#22)' },
      { hash: '6e0b3d7', kind: 'deps', subject: 'Update module github.com/platform-upstream/app-foundation to v1.30.4 (#21)' },
      { hash: 'c82a5f1', kind: 'deps', subject: 'Update non-major (#20)' },
      { hash: '93d7e46', kind: 'internal', subject: 'test: Scanner-Fixture mit festem Datum statt time.Now()' },
      { hash: '0ab64c2', kind: 'internal', subject: 'AGENTS: Mengen-Parser und Einheiten' },
      { hash: 'e41f8b5', kind: 'internal', subject: 'ci: Phone-Audit auch bei 375 px' },
    ],
  },
  {
    id: 'fotobuch', app: 'fotobuch', label: 'Fotobuch', range: '14. bis 18. Dezember', deliveries: 9, release: 'f51',
    moreCommits: { count: 22, internal: 19 },
    why: 'Woche 51: neun Auslieferungen, ein Hinweis. Apps ohne Versionsnummer sammeln eine Woche.',
    commits: [
      { hash: 'a71c0d3', kind: 'feature', to: 'Gemeinsame Alben', subject: 'Alben: Mitglieder mit Rolle (lesen, beitragen), Einladung per Link mit 7 Tagen Gültigkeit' },
      { hash: '2be9f54', kind: 'feature', to: 'Gemeinsame Alben', subject: 'Upload: Fotos landen im gewählten Album, Autor als Initialen am Bild' },
      { hash: '8c4d1aa', kind: 'feature', to: 'Gemeinsame Alben', subject: 'Push: „Neue Fotos im Album“ höchstens einmal pro Stunde' },
      { hash: 'd5e2b07', kind: 'feature', to: 'Serienbilder als Stapel', subject: 'dedupe: pHash-Gruppen (Hamming ≤ 6) innerhalb von 90 s als Stapel' },
      { hash: '61fa9c8', kind: 'feature', to: 'Serienbilder als Stapel', subject: 'dedupe: schärfstes Bild per Laplace-Varianz nach oben' },
      { hash: '0e3b7f6', kind: 'feature', to: 'Album als Fotobuch-PDF', subject: 'export: Album als PDF (A4 quer, 300 dpi, 24–60 Seiten, Layout aus Bildformaten)' },
      { hash: '5ac2e91', kind: 'fix', to: 'Videos', subject: 'fix: Videos aus HEVC-Upload ohne Tonspur transkodiert' },
      { hash: 'b8f0d24', kind: 'fix', to: 'Aufnahmedatum', subject: 'fix: Aufnahmedatum aus Dateiname IMG-YYYYMMDD-WA, wenn EXIF fehlt' },
      { hash: '4c17e8f', kind: 'deps', subject: 'Updates: app-foundation v1.30.4, Vite 8.4, Go 1.27.5' },
      { hash: 'f92b6a3', kind: 'internal', subject: 'Test: Upload-Sheet erst offen abwarten, Schliessen unter Last wiederholen' },
      { hash: '37e5c0b', kind: 'internal', subject: 'Perf-Guard: Einstieg plus vorgeladene Chunks (170 kB)' },
      { hash: 'aa04d79', kind: 'internal', subject: 'AGENTS: Rollen in Alben' },
    ],
  },
];

/** Rules the model gets with the commits (shown in the draft so the owner can judge them). */
export const MODEL_RULES = [
  'Nur was jemand in der App sieht oder merkt. Abhängigkeiten, Tests, CI, Doku und Umbauten fallen weg.',
  'Höchstens vier Neuerungen, je ein Titel mit zwei bis vier Wörtern und ein Satz zum Nutzen in Du-Form.',
  'Korrekturen als kurze Zeilen, ohne „Fehler behoben“ davor.',
  'Echte Zahlen aus den Commits übernehmen (0.4 statt 1.2 Sekunden), keine erfinden.',
  'Keine Werbewörter (nahtlos, smart, einfach), keine Ausrufezeichen.',
  'Jede Zeile nennt die Commits, aus denen sie stammt. Eine Zeile ohne Quelle wird verworfen.',
  'Icon aus der Liste des Fundaments, Sprache wie die App (de, bei geteilten Apps de und en).',
];
