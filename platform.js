// The platform and how it is built, as data for the drawings in app.js. Public-safe: no hostnames,
// domains, people or accounts; figures are counts of things in the repos.
window.CASTILLO_PLATFORM = {
  platform: {
    lead: 'Ein Mini-PC zu Hause, ohne offene Ports. Alles vom Betriebssystem bis zur App steht als Code in Git.',

    // Figures that need no sentence
    figures: [
      { n: '0', label: 'offene Ports', color: '#e8603c' },
      { n: '1', label: 'Knoten, 6 Kerne, 24 GB', color: '#f2a93b' },
      { n: '36', label: 'Bausteine der Plattform', color: '#4f8df5' },
      { n: '25', label: 'Repos an der eigenen CI', color: '#2fb380' },
      { n: '2', label: 'Backup-Läufe, täglich und wöchentlich', color: '#22a6b3' },
      { n: '18', label: 'geteilte UI-Module', color: '#9b7bea' },
    ],

    // Architecture: nodes on a 1200 x 640 board, edges between them, flows that light a path.
    nodes: [
      { id: 'family', x: 20, y: 40, t: 'Familie', s: 'Handy + iPad', i: 'phone', c: '#f2a93b' },
      { id: 'ai', x: 20, y: 160, t: 'KI-Assistent', s: 'über MCP', i: 'sparkle', c: '#5b6cf0' },
      { id: 'dev', x: 20, y: 330, t: 'Agenten', s: 'Claude Code', i: 'bot', c: '#2fb380' },
      { id: 'cf', x: 280, y: 95, t: 'Cloudflare', s: 'Tunnel + Login', i: 'shield', c: '#9b7bea' },
      { id: 'gh', x: 280, y: 330, t: 'GitHub', s: 'Code + Tags', i: 'git', c: '#1d2433' },
      { id: 'traefik', x: 565, y: 60, t: 'Traefik', s: 'Eingang', i: 'door', c: '#4f8df5', home: true },
      { id: 'apps', x: 795, y: 60, t: 'Apps', s: 'Go + React', i: 'grid', c: '#f2a93b', home: true },
      { id: 'dir', x: 1025, y: 60, t: 'Directory', s: 'Wer ist wer', i: 'users', c: '#9b7bea', home: true },
      { id: 'mcp', x: 565, y: 180, t: 'MCP-Server', s: 'Werkzeuge', i: 'plug', c: '#5b6cf0', home: true },
      { id: 'llm', x: 795, y: 180, t: 'KI-Gateway', s: 'mit Budget', i: 'sparkle', c: '#5b6cf0', home: true },
      { id: 'ci', x: 565, y: 300, t: 'CI', s: 'Argo + BuildKit', i: 'cog', c: '#e8603c', home: true },
      { id: 'zot', x: 795, y: 300, t: 'Registry', s: 'Images, Charts', i: 'box', c: '#4f8df5', home: true },
      { id: 'flux', x: 1025, y: 300, t: 'Flux', s: 'GitOps', i: 'refresh', c: '#2fb380', home: true },
      { id: 'eso', x: 795, y: 420, t: 'Secrets', s: 'im Cluster', i: 'key', c: '#d4a017', home: true },
      { id: 'ops', x: 1025, y: 420, t: 'Betrieb', s: 'Backup + Logs', i: 'chart', c: '#22a6b3', home: true },
      { id: 'models', x: 1275, y: 180, t: 'Modelle', s: 'in der Cloud', i: 'cloud', c: '#5b6cf0', cloud: true },
      { id: 'backup', x: 1275, y: 420, t: 'Grafana + S3', s: 'Logs, Backups', i: 'cloud', c: '#22a6b3', cloud: true },
      { id: 'akeyless', x: 795, y: 556, t: 'Akeyless', s: 'Secret-Quelle', i: 'lock', c: '#d4a017', cloud: true },
    ],
    edges: [
      ['family', 'cf'], ['ai', 'cf'], ['cf', 'traefik'], ['traefik', 'apps'], ['apps', 'dir'],
      ['cf', 'mcp'], ['mcp', 'apps'], ['apps', 'llm'], ['llm', 'models'],
      ['dev', 'gh'], ['gh', 'ci'], ['ci', 'zot'], ['zot', 'flux'], ['flux', 'apps'],
      ['akeyless', 'eso'], ['eso', 'apps'], ['apps', 'ops'], ['ops', 'backup'],
    ],
    // Hand-laid routes through the gaps between the columns, so no line crosses a box
    routes: {
      'eso>apps': 'M795 459H786Q778 459 778 447V111Q778 99 786 99H795',
      'flux>apps': 'M1025 339H1014Q1001 339 1001 326V128Q1001 116 994 116H991',
      'apps>ops': 'M991 84H1004Q1015 84 1015 96V446Q1015 459 1020 459H1025',
      'mcp>apps': 'M761 219H770Q778 219 778 207V126Q778 118 786 118H795',
    },
    flows: [
      { id: 'request', t: 'Aufruf einer App', i: 'phone', c: '#f2a93b', path: [['family', 'cf'], ['cf', 'traefik'], ['traefik', 'apps'], ['apps', 'dir']], text: 'Die Anmeldung prüft Cloudflare, der Tunnel bringt die Anfrage nach Hause, die App fragt Directory, wer das ist.' },
      { id: 'deploy', t: 'Neue Version', i: 'rocket', c: '#e8603c', path: [['dev', 'gh'], ['gh', 'ci'], ['ci', 'zot'], ['zot', 'flux'], ['flux', 'apps']], text: 'Ein Push startet die eigene CI. Sie baut, prüft, erstellt ein Release, und Flux rollt es aus.' },
      { id: 'ai', t: 'KI-Assistent', i: 'sparkle', c: '#5b6cf0', path: [['ai', 'cf'], ['cf', 'mcp'], ['mcp', 'apps'], ['apps', 'llm'], ['llm', 'models']], text: 'Ein KI-Assistent bedient die Apps über MCP, eine offene Schnittstelle für KI-Werkzeuge. Apps erreichen Sprachmodelle nur über das Gateway.' },
      { id: 'safe', t: 'Backup', i: 'key', c: '#22a6b3', path: [['akeyless', 'eso'], ['eso', 'apps'], ['apps', 'ops'], ['ops', 'backup']], text: 'Passwörter und Schlüssel kommen nur aus Akeyless. Logs gehen laufend in die Cloud, Backups täglich und wöchentlich.' },
    ],

    // Delivery as a conveyor
    pipeline: [
      { t: 'Push', s: 'Webhook', i: 'git' },
      { t: 'Prüfen', s: 'Tests im Build', i: 'check' },
      { t: 'Release', s: 'Version aus dem Commit', i: 'tag' },
      { t: 'Ausliefern', s: 'Flux', i: 'refresh' },
      { t: 'Läuft', s: 'sonst Rollback', i: 'heart' },
    ],

    // What it is built with: name, logo (logos/tech, Simple Icons, CC0), brand colour, what it does here
    tech: [
      ['Go', 'go', '#00add8', 'Der Server hinter fast jeder App: ein Programm, eine Datei'],
      ['React', 'react', '#0aa5cf', 'Die Oberfläche jeder App'],
      ['TypeScript', 'typescript', '#3178c6', 'Findet Fehler in der Oberfläche schon beim Bauen'],
      ['Vite', 'vite', '#9135ff', 'Baut die Oberfläche'],
      ['SQLite', 'sqlite', '#003b57', 'Fast jede App hat ihre eigene Datenbank in einer Datei'],
      ['Three.js', 'threedotjs', '#1d2433', 'Zeichnet das Hausmodell und die Spiele in 3D'],
      ['Kubernetes', 'kubernetes', '#326ce5', 'Startet, überwacht und erneuert alle Apps'],
      ['K3s', 'k3s', '#d99b00', 'Kubernetes, klein genug für einen Mini-PC'],
      ['Helm', 'helm', '#0f1689', 'Beschreibt, wie eine App installiert wird'],
      ['Flux', 'flux', '#5468ff', 'Holt den Sollzustand aus Git und stellt ihn her'],
      ['Argo', 'argo', '#ef7b4d', 'Baut, prüft und liefert jede Änderung aus'],
      ['Traefik', 'traefikproxy', '#24a1c1', 'Schickt jede Anfrage zur richtigen App'],
      ['Cloudflare', 'cloudflare', '#f38020', 'Tunnel nach Hause und Anmeldung, ohne offenen Port'],
      ["Let's Encrypt", 'letsencrypt', '#003a70', 'Stellt die Zertifikate aus'],
      ['Grafana', 'grafana', '#f46800', 'Zeigt Logs und Messwerte'],
      ['Ubuntu', 'ubuntu', '#e95420', 'Das Betriebssystem des Mini-PC'],
      ['Ansible', 'ansible', '#ee0000', 'Richtet den Server aus dem Code ein'],
      ['OpenTofu', 'opentofu', '#d9ae00', 'Verwaltet die Cloud-Dienste als Code'],
      ['Renovate', 'renovate', '#308be3', 'Hält alle Abhängigkeiten aktuell'],
      ['GitHub', 'github', '#181717', 'Hier liegt der Code'],
      ['Claude', 'claude', '#d97757', 'Schreibt den grössten Teil des Codes'],
      ['Home Assistant', 'homeassistant', '#18a5d6', 'Verbindet das Haus mit der Haus-App'],
      ['Vitest', 'vitest', '#4f9a12', 'Testet die Oberfläche'],
      ['pnpm', 'pnpm', '#e08a10', 'Holt die Pakete für den Bau'],
    ],
  },

  how: {
    lead: 'Den grössten Teil von Code und Betrieb erledigen KI-Agenten. Eine Person gibt die Aufgaben und entscheidet.',
    // The loop of a change, clockwise from the owner
    loop: [
      { t: 'Eine Person', s: 'Aufgabe, oft vom Handy', i: 'user', c: '#f2a93b' },
      { t: 'Agenten', s: 'Claude Code', i: 'bot', c: '#2fb380' },
      { t: 'Anleitungen', s: 'lesen, dann bauen', i: 'book', c: '#5b6cf0' },
      { t: 'Push', s: 'oder Pull Request', i: 'git', c: '#1d2433' },
      { t: 'CI + Release', s: 'im eigenen Cluster', i: 'cog', c: '#e8603c' },
      { t: 'Produktion', s: 'Rollout oder Rollback', i: 'rocket', c: '#4f8df5' },
      { t: 'Bot im Chat', s: 'meldet, entscheidet nie', i: 'chat', c: '#e0477c' },
    ],
    cards: [
      { big: '16', title: 'Anleitungen für Agenten (Skills)', color: '#5b6cf0' },
      { big: '127', title: 'Seiten Wissensspeicher (Brain)', color: '#2fb380' },
      { big: '2', title: 'Plattformen, gemeinsamer Code', color: '#f2a93b' },
    ],
    // Commits per day over every repo of both organisations, each commit counted once (git log origin/main, 2026-12-23).
    commits: [["2026-10-28", 193], ["2026-10-29", 92], ["2026-10-30", 52], ["2026-10-31", 368], ["2026-11-01", 325], ["2026-11-02", 64], ["2026-11-03", 1], ["2026-11-04", 11], ["2026-11-05", 0], ["2026-11-06", 14], ["2026-11-07", 148], ["2026-11-08", 89], ["2026-11-09", 112], ["2026-11-10", 48], ["2026-11-11", 37], ["2026-11-12", 526], ["2026-11-13", 159], ["2026-11-14", 99], ["2026-11-15", 25], ["2026-11-16", 121], ["2026-11-17", 156], ["2026-11-18", 84], ["2026-11-19", 22], ["2026-11-20", 110], ["2026-11-21", 201], ["2026-11-22", 180], ["2026-11-23", 260], ["2026-11-24", 26], ["2026-11-25", 1], ["2026-11-26", 2], ["2026-11-27", 0], ["2026-11-28", 99], ["2026-11-29", 60], ["2026-11-30", 156], ["2026-12-01", 3], ["2026-12-02", 4], ["2026-12-03", 2], ["2026-12-04", 0], ["2026-12-05", 105], ["2026-12-06", 150], ["2026-12-07", 376], ["2026-12-08", 325], ["2026-12-09", 146], ["2026-12-10", 38], ["2026-12-11", 54], ["2026-12-12", 34], ["2026-12-13", 84], ["2026-12-14", 185], ["2026-12-15", 3], ["2026-12-16", 2], ["2026-12-17", 2], ["2026-12-18", 87], ["2026-12-19", 75], ["2026-12-20", 126], ["2026-12-21", 234], ["2026-12-22", 182]],
    timeline: [
      { date: '28.10.2026', short: 'Castillo startet', i: 'castle', text: 'Castillo entsteht aus der Codebasis einer befreundeten Plattform, mit eigener Organisation und eigenem Server.' },
      { date: '31.10.2026', short: 'Gemeinsamer Code', i: 'git', text: 'Vier Apps teilen sich beide Plattformen von nun an: Directory, Console, Paper und Memory. Die erste Kinder-App geht live.' },
      { date: '11.11.2026', short: 'Das Brain', i: 'book', text: 'Ein Wissensspeicher in Git, aus dem die Agenten zu jeder Aufgabe die passenden Seiten erhalten.' },
      { date: '28.11.2026', short: 'Das Haus als Modell', i: 'house', text: 'Die Haus-App zeigt das ganze Haus als Modell: jede Lampe, jeder Taster, jedes Kabel.' },
      { date: '07.12.2026', short: 'Eine Designsprache', i: 'layers', text: 'Alle Apps bekommen ein gemeinsames Fundament mit einer Designsprache und neuen App-Icons. Pro App ändern sich nur Farbe und Logo.' },
      { date: '12.12.2026', short: 'Pizzeria', i: 'pizza', text: 'Ein neues Spiel: Die Kinder backen mit Koch Luigi Pizza, vom Teig bis zum Holzofen.' },
      { date: '21.12.2026', short: 'Design System', i: 'brush', text: 'Das Design System bekommt eine öffentliche Seite, auf der man jede Komponente ausprobieren kann.' },
      { date: '23.12.2026', short: 'Finance neu gerechnet', i: 'wallet', text: 'Finance rechnet jede Zahl an einer Stelle und zeigt Depot-Analyse und Prognose mit Bandbreite.' },
    ],
  },
};
