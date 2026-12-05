/* Öffentliche URLs der Designsprache (veröffentlicht unter
   https://castillo-platform.github.io/castillo-showcase/entwuerfe/designsprache/).
   Diese Links sind verteilt (Nik, Home-Bildschirm-Icons). Nichts davon darf umbenannt oder entfernt werden;
   Neues darf dazukommen. tests/accept.js (Aufgabe „Links“) lädt jede URL und prüft, dass sie richtig rendert.
   Pfade relativ zu entwuerfe/designsprache/. */
const PUBLISHED = 'https://castillo-platform.github.io/castillo-showcase/entwuerfe/designsprache/';
const DIRS = ['a', 'b', 'c'];
const FARBEN = ['zurueckhaltend', 'ausgewogen', 'kraeftig'];
/* Hash-Routen der Prototypen (je App) */
const PROTO_ROUTES = {
  paper: ['home', 'list', 'due', 'home/doc:p1', 'home/doc:p2', 'home/suggest:paper', 'home/doc:p2/folder:p2', 'home/kind:Rechnung'],
  finance: ['home', 'list', 'goals', 'list/booking:1', 'home/account:depot', 'goals/goal:g2', 'home/suggest:finance', 'home/profil'],
  omni: ['home', 'tasks', 'mail', 'mail/mail:m2', 'home/suggest:omni', 'home/day:heute'],
};
/* Hash-Routen des Kits (Richtung/App/Ansicht/Gerät/…) */
const KIT_ROUTES = ['a/finance/app/phone/home', 'b/paper/app/phone/home', 'c/omni/app/phone/home', 'a/paper/kit/phone/home', 'a/finance/app/desktop/home', 'a/cook/app/phone/home', 'a/read/app/phone/home'];
/* Anker der Vergleichsseite */
const ANCHORS = ['vg-cards-h', 'vgCards', 'vg-matrix-h', 'vgViews', 'vgFarben', 'vgApps', 'vgMatrix', 'vg-niiku-h', 'vg-layers-h', 'vg-atelier-h', 'vg-why-h'];
/* Manifest-Felder, an denen installierte Home-Bildschirm-Icons hängen */
const MANIFEST = { id: './', start_url: './', scope: './' };

function pages() {
  const out = [];
  const add = (url, kind, expect = {}) => out.push({ url, kind, ...expect });
  /* Vergleichsseite */
  add('', 'vergleich'); add('index.html', 'vergleich');
  for (const f of FARBEN) add(`index.html?farbe=${f}`, 'vergleich', { farbe: f });
  for (const a of ANCHORS) add(`index.html#${a}`, 'vergleich', { anchor: a });
  /* Kit */
  add('kit/', 'kit'); add('kit/index.html', 'kit');
  for (const f of FARBEN) add(`kit/index.html?farbe=${f}`, 'kit', { farbe: f });
  for (const r of KIT_ROUTES) add(`kit/index.html#${r}`, 'kit', { hash: r });
  add('kit/index.html?brand=niiku', 'kit', { brand: 'niiku' });
  /* Prototypen */
  for (const d of DIRS) {
    add(`${d}/`, 'proto'); add(`${d}/index.html`, 'proto');
    for (const [app, routes] of Object.entries(PROTO_ROUTES)) for (const r of routes) add(`${d}/index.html#${app}/${r}`, 'proto', { hash: `${app}/${r}` });
    for (const f of FARBEN) add(`${d}/index.html?farbe=${f}#paper/home`, 'proto', { farbe: f, hash: 'paper/home' });
    for (const app of Object.keys(PROTO_ROUTES)) add(`${d}/index.html?brand=niiku#${app}/home`, 'proto', { brand: 'niiku', hash: `${app}/home` });
    for (const app of Object.keys(PROTO_ROUTES)) add(`${d}/index.html?open=more#${app}/home`, 'proto', { more: true, hash: `${app}/home` });
    add(`${d}/index.html?farbe=kraeftig&brand=niiku&open=more#finance/home`, 'proto', { farbe: 'kraeftig', brand: 'niiku', more: true, hash: 'finance/home' });
    add(`${d}/index.html?embed=1#paper/home`, 'proto', { hash: 'paper/home' });
    add(`${d}/manifest.webmanifest`, 'manifest');
  }
  return out;
}
module.exports = { PUBLISHED, DIRS, FARBEN, PROTO_ROUTES, KIT_ROUTES, ANCHORS, MANIFEST, pages };
if (require.main === module) for (const p of pages()) console.log(PUBLISHED + p.url);
