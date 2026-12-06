/* cs · Entwurf: Shell, Router mit History und Rand-Wischen, Seiten der fünf Apps, Sheet, Toast, Bausteine.
   Keine Verzweigung nach Richtung: alle Unterschiede kommen aus themes/<id>.css.
   Die einzige Variante, die JS kennt, liest es aus dem Token --cs-theme-topbar-variant. */
(() => {
  'use strict';
  const D = CsData, APPS = CsBrand.APPS, THEMES = CsBrand.THEMES;
  const appEl = document.getElementById('app');
  const frame = document.getElementById('mkDeviceFrame');
  /* Prototyp a/, b/, c/: eine Richtung, ohne Entwurfs-Leiste, Dokument scrollt (iOS: Statusleisten-Tap, Scroll-Anchoring, 120 Hz) */
  const PROTO = document.documentElement.dataset.csProto || null;
  const PARAMS = new URLSearchParams(location.search);
  /* Plattform-Marke zur Laufzeit (Chart-Values): castillo ist der Standard, niiku eine erfundene Beispielmarke */
  const BRAND = PARAMS.get('brand') === 'niiku' ? 'niiku' : 'castillo';
  const PLATFORM = {
    castillo: { name: 'castillo', glyph: '<path d="M4 20V9h3V6h2v3h2V5h2v4h2V6h2v3h3v11h-6v-5h-4v5z"/>' },
    niiku: { name: 'niiku', glyph: '<circle cx="12" cy="12" r="8.5" opacity=".35"/><circle cx="12" cy="12" r="4.2"/>' },
  };
  const platformMark = () => `<span class="cs-platform"><svg viewBox="0 0 24 24" aria-hidden="true">${PLATFORM[BRAND].glyph}</svg>${PLATFORM[BRAND].name}</span>`;
  /* Farbstufe zur Laufzeit (?farbe=zurueckhaltend|ausgewogen|kraeftig), Standard ausgewogen; gilt für Prototyp, Kit und Vergleich */
  const FARBEN = [{ id: 'zurueckhaltend', label: 'zurückhaltend' }, { id: 'ausgewogen', label: 'ausgewogen' }, { id: 'kraeftig', label: 'kräftig' }];
  let FARBE = FARBEN.some(f => f.id === PARAMS.get('farbe')) ? PARAMS.get('farbe') : 'ausgewogen';
  const applyFarbe = () => { document.documentElement.setAttribute('data-cs-farbe', FARBE); document.querySelectorAll('[data-farbe]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.farbe === FARBE))); };
  applyFarbe();
  /* Glas-Stufe (?glas=klar|standard|deckend), wirkt nur in Richtungen mit Glas (D); Standard ohne Parameter */
  const GLAS = [{ id: 'klar', label: 'klar' }, { id: 'standard', label: 'Standard' }, { id: 'deckend', label: 'deckend' }];
  let GLASS = GLAS.some(g => g.id === PARAMS.get('glas')) ? PARAMS.get('glas') : 'standard';
  const applyGlas = () => { document.documentElement.setAttribute('data-cs-glas', GLASS); document.querySelectorAll('[data-glas]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.glas === GLASS))); };
  applyGlas();
  function setGlas(id) {
    if (!GLAS.some(g => g.id === id)) return;
    GLASS = id; applyGlas();
    const q = new URLSearchParams(location.search); id === 'standard' ? q.delete('glas') : q.set('glas', id); q.delete('open');
    const t = q.toString(); history.replaceState(history.state, '', `${location.pathname}${t ? `?${t}` : ''}${location.hash}`);
  }
  function setFarbe(id) {
    if (!FARBEN.some(f => f.id === id)) return;
    FARBE = id; applyFarbe();
    if (PROTO) protoChrome();
    const q = new URLSearchParams(location.search); id === 'ausgewogen' ? q.delete('farbe') : q.set('farbe', id); q.delete('open');
    const t = q.toString(); history.replaceState(history.state, '', `${location.pathname}${t ? `?${t}` : ''}${location.hash}`);
  }
  const keepSearch = () => { const q = new URLSearchParams(location.search); q.delete('open'); q.delete('embed'); const t = q.toString(); return t ? `?${t}` : ''; };
  const PROTO_APPS = ['paper', 'finance', 'omni'];
  const mkInert = v => { const m = document.getElementById('mk'); if (m) m.inert = v; };
  /* Scrollstand einer Seite: die oberste Seite scrollt im Prototyp mit dem Dokument, eingefrorene Seiten intern */
  const inFlow = sec => PROTO && !sec.classList.contains('is-frozen');
  const scY = sec => (inFlow(sec) ? window.scrollY : sec.querySelector('[data-scroll]').scrollTop);
  const setScY = (sec, y) => { if (inFlow(sec)) window.scrollTo(0, y); else sec.querySelector('[data-scroll]').scrollTop = y; };
  function freeze(sec) {
    if (!sec || !inFlow(sec)) return;
    const y = window.scrollY;
    sec.classList.add('is-frozen');
    sec.querySelector('[data-scroll]').scrollTop = y;
    if (sec._key) S.scroll.set(sec._key, y);
  }
  function unfreeze(sec) {
    if (!PROTO || !sec || !sec.classList.contains('is-frozen')) return;
    const y = sec.querySelector('[data-scroll]').scrollTop;
    sec.classList.remove('is-frozen');
    window.scrollTo(0, y);
  }
  const RM = matchMedia('(prefers-reduced-motion: reduce)');

  /* =================== Format (de-CH, echtes Minus, € mit schmalem festem Leerzeichen) =================== */
  const nf2 = new Intl.NumberFormat('de-CH', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const nf0 = new Intl.NumberFormat('de-CH', { maximumFractionDigits: 0 });
  const NB = ' ', MINUS = '−';
  const NNB = ' '; /* schmales festes Leerzeichen vor €: einheitlicher Abstand Wert–Einheit */
  const q = s => s.replace(/'/g, '’');
  const n2 = (v, sign) => (v < 0 ? MINUS : sign && v > 0 ? '+' : '') + q(nf2.format(Math.abs(v)));
  const n0 = v => { const r = Math.round(Math.abs(v)); return (v < 0 && r ? MINUS : '') + q(nf0.format(r)); }; /* kaufmännisch: −38.5 → −39 */
  /* Einheit mit festem Abstand (PR 21: .cs-unit--gap 0.2 em per CSS statt Leerzeichen in der Einheitengrösse) */
  const EUR = '<span class="cs-unit cs-unit--gap">€</span>';
  const MON = ['Jan.', 'Feb.', 'März', 'Apr.', 'Mai', 'Juni', 'Juli', 'Aug.', 'Sept.', 'Okt.', 'Nov.', 'Dez.'];
  const MONL = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'];
  const WD = ['So.', 'Mo.', 'Di.', 'Mi.', 'Do.', 'Fr.', 'Sa.'];
  const dt = s => { const [y, m, d] = s.split('-').map(Number); return new Date(Date.UTC(y, m - 1, d)); };
  const TODAY = dt(D.today);
  const days = s => Math.round((dt(s) - TODAY) / 864e5);
  const short = s => { const d = dt(s); return `${d.getUTCDate()}.${NB}${MON[d.getUTCMonth()]}`; };
  const dayLabel = s => { const n = days(s); if (n === 0) return 'Heute'; if (n === -1) return 'Gestern'; const d = dt(s); return `${WD[d.getUTCDay()]}, ${d.getUTCDate()}.${NB}${MON[d.getUTCMonth()]}`; };
  /* Weiche Trennstellen für lange Komposita in schmalen Kacheln: nicht jede Engine trennt Deutsch (WebKit unter Linux nicht). */
  const shy = (s) => s.replace(/(kosten|beitrags|lohn|steuer)((?:ab)?rechnung)/gi, '$1\u00AD$2').replace(/(neben)(kosten)/gi, '$1\u00AD$2').replace(/(honorar)(rechnung)/gi, '$1\u00AD$2');
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const sum = (a, f) => a.reduce((s, x) => s + f(x), 0);
  const pct = v => `${String(v).replace('-', MINUS)}${NB}%`;

  /* =================== Bausteine (HTML) =================== */
  const I = (n, cls = 'cs-i', label = '') => icon(n, cls, label);
  const dataVars = n => `--cs-ichip-bg:var(--cs-color-data-${n});--cs-ichip-fg:var(--cs-color-data-${n}-on);--cs-ichip-glyph:var(--cs-color-data-${n}-text)`;
  const ichip = (ic, data, cls = '') => `<span class="cs-ichip ${cls}"${data != null ? ` style="${dataVars(data)}"` : ''}>${I(ic)}</span>`;
  /* App-eigene Objekte (Dokumentarten, Ordner, Ziele, Einkauf): zurückhaltend in Datenfarbe, ab „ausgewogen“ in der App-Palette (components.css, Farbstufen) */
  const ownChip = (ic, data, cls = '') => `<span class="cs-ichip cs-ichip--own ${cls}" style="${dataVars(data).replace(/--cs-ichip-/g, '--cs-own-')}">${I(ic)}</span>`;
  const mark = (id, cls = '') => Art.mark(id).replace('class="cs-mark"', `class="cs-mark ${cls}"`);
  const initials = t => `<span class="cs-initials" aria-hidden="true">${esc(t)}</span>`;
  const chev = () => I('chevR', 'cs-i cs-row__chev');
  const sr = t => `<span class="cs-sr">${t}</span>`;
  const dot = () => `<span class="cs-dot" aria-hidden="true"></span>${sr('Neu: ')}`;

  /* Zeile. Pusht (a mit data-push), schaltet um (button) oder zeigt nur an (div). */
  function row(o) {
    const tag = o.push || o.tab ? 'a' : o.action ? 'button' : 'div';
    let attrs = '';
    if (o.push) attrs = `href="${hrefFor(o.push)}" data-push="${o.push}"`;
    else if (o.tab) attrs = `href="${hrefFor(null, o.tab)}" data-tab="${o.tab}"`;
    else if (o.action) attrs = `type="button" data-action="${o.action}"${o.id ? ` data-id="${o.id}"` : ''}`;
    if (o.attrs) attrs += ' ' + o.attrs;
    if (o.menu) attrs += ` data-menu="${o.menu}" aria-keyshortcuts="Shift+F10"`;
    const cls = ['cs-row', o.lead === undefined ? 'cs-row--nolead' : '', o.cls || '', o.unread ? 'cs-row--unread' : ''].join(' ').trim();
    const lead = o.lead === undefined ? '' : `<span class="cs-row__lead">${o.lead}</span>`;
    const title = `<span class="cs-row__title${o.wrap ? ' cs-row__title--wrap' : ''}">${o.dot ? dot() : ''}${o.title}</span>`;
    const sub = o.sub ? `<span class="cs-row__subtitle">${o.sub}</span>` : '';
    const snip = o.snippet ? `<span class="cs-row__snippet">${o.snippet}</span>` : '';
    const end = (o.value || o.meta) ? `<span class="cs-row__end">${o.value ? `<span class="cs-row__value ${o.tone || ''}">${o.value}</span>` : ''}${o.meta ? `<span class="cs-row__meta ${o.metaTone || ''}">${o.meta}</span>` : ''}</span>` : '<span></span>';
    const trail = o.push || o.tab ? chev() : (o.trail || '<span></span>');
    const extra = o.extra ? `<span class="cs-row__extra">${o.extra}</span>` : '';
    return `<li data-id="${o.key}"${o.liCls ? ` class="${o.liCls}"` : ''}><${tag} class="${cls}" ${attrs} data-fk="${o.key}">${lead}<span class="cs-row__body">${title}${sub}${snip}</span>${end}${trail}${extra}</${tag}>${o.after || ''}</li>`;
  }
  const group = (items, cls = '') => `<ul class="cs-group ${cls}" role="list">${items.join('')}</ul>`;
  let uid = 0;
  const nid = p => `${p}-${++uid}`;
  function section(title, side = '') {
    return `<div class="cs-section"><h2>${title}</h2>${side}</div>`;
  }
  const sideText = t => `<span class="cs-section__side">${t}</span>`;
  const sideLink = (label, tab, srLabel) => `<a class="cs-section__link" href="${hrefFor(null, tab)}" data-tab="${tab}" data-fk="link:${tab}">${label}${srLabel ? sr(' ' + srLabel) : ''}</a>`;

  function stats(items) {
    return `<dl class="cs-stats">${items.map(s => `<div class="cs-stat"><dt class="cs-stat__label">${s.label}</dt><dd class="cs-stat__value">${s.value}</dd>${s.delta ? `<dd class="cs-stat__delta ${s.deltaTone || ''}">${s.delta}</dd>` : ''}</div>`).join('')}</dl>`;
  }
  function chips(list, cur) {
    return `<div class="cs-chips-wrap"><div class="cs-chips" role="group" aria-label="Filter">${list.map(c => `<button class="cs-chip" type="button" aria-pressed="${c.id === cur}" data-action="chip" data-id="${c.id}" data-fk="chip:${c.id}"><span class="cs-chip__pill">${I('check', 'cs-i cs-chip__check')}${c.label}${c.count != null ? ` <span class="cs-chip__count">${c.count}</span>` : ''}</span></button>`).join('')}</div></div>`;
  }
  function search(label, value, active) {
    return `<div class="cs-search${active ? ' is-active' : ''}" role="search"><div class="cs-search__box"><label class="cs-search__field">${I('search')}<span class="cs-sr">${label}</span><input type="search" placeholder="Suchen" enterkeyhint="search" autocomplete="off" spellcheck="false" data-search value="${esc(value)}" data-fk="search"></label><button class="cs-search__clear" type="button" aria-label="Suche leeren" data-action="clear"${value ? '' : ' hidden'}>${I('xCircle')}</button></div><button class="cs-search__cancel" type="button" data-action="search-cancel" data-fk="btn:search-cancel"${active ? '' : ' hidden'}>Abbrechen</button></div>`;
  }
  /* Keine Treffer: Lupe und Suchbegriff zeigen (Tippfehler sichtbar), sonst Filter-Hinweis */
  function noHits(st, thing) {
    const t = st.q.trim();
    if (t) return `<div class="cs-empty" role="status">${I('search')}<p class="cs-empty__title">Keine Treffer für „${esc(t)}“</p><p>Prüfe die Schreibweise oder suche nach dem Absender.</p>${st.chip !== 'all' ? btn('In allen suchen', { kind: 'secondary', action: 'reset-chip', compact: true }) : ''}</div>`;
    return empty('search', `${thing} passt zu diesem Filter.`, btn('Filter zurücksetzen', { kind: 'secondary', action: 'reset-filter', compact: true }));
  }
  function segment(opts, cur, label) {
    const i = Math.max(0, opts.findIndex(o => o.id === cur));
    return `<div class="cs-segment" role="group" aria-label="${label}" style="--n:${opts.length};--i:${i}"><span class="cs-segment__thumb" aria-hidden="true"></span>${opts.map(o => `<button type="button" aria-pressed="${o.id === cur}" data-action="seg" data-id="${o.id}" data-fk="seg:${o.id}">${o.label}</button>`).join('')}</div>`;
  }
  const btn = (label, { kind = 'primary', action, id, icon: ic, block, compact, attrs = '', fk } = {}) =>
    `<button class="cs-btn cs-btn--${kind}${block ? ' cs-btn--block' : ''}${compact ? ' cs-btn--compact' : ''}" type="button"${action ? ` data-action="${action}"` : ''}${id ? ` data-id="${id}"` : ''} data-fk="${fk || `btn:${action || label}`}" ${attrs}>${ic ? I(ic) : ''}<span>${label}</span></button>`;
  /* Hauptaktion der Leiste: höchstens eine, rechts, als Akzent-Kapsel. Alles andere randlos und neutral. */
  const capsule = (label, { action, id, icon: ic } = {}) =>
    `<button class="cs-capsule" type="button" data-action="${action}"${id ? ` data-id="${esc(id)}"` : ''} data-fk="btn:capsule"><span class="cs-capsule__pill">${ic ? I(ic) : ''}<span>${label}</span></span></button>`;
  function kv(rows) {
    return `<dl class="cs-group cs-kv">${rows.filter(Boolean).map(r => {
      const val = r.push || r.action
        ? `<${r.push ? 'a' : 'button'} class="cs-kv__btn" ${r.push ? `href="${hrefFor(r.push)}" data-push="${r.push}"` : `type="button" data-action="${r.action}" data-id="${r.id || ''}"`} data-fk="kv:${r.k}">${r.lead || ''}<span class="cs-kv__value">${r.v}</span>${I('chevR', 'cs-i cs-row__chev')}</${r.push ? 'a' : 'button'}>`
        : `${r.lead || ''}<span class="cs-kv__value${r.num ? ' cs-kv__value--num' : ''}">${r.v}</span>`;
      return `<div class="cs-kv__row${r.stack ? ' cs-kv__row--stack' : ''}"><dt>${r.k}</dt><dd>${val}</dd></div>`;
    }).join('')}</dl>`;
  }
  const status = (label, tone, ic) => `<span class="cs-status" style="--c:var(--cs-color-text-${tone})">${ic ? I(ic) : ''}${label}</span>`;
  const empty = (ic, text, action = '') => `<div class="cs-empty">${I(ic)}<p>${text}</p>${action}</div>`;

  /* =================== Zustand =================== */
  /* Tabs und „Mehr“-Einträge kommen aus den App-Dateien (apps/*.js), siehe „App-Schnittstelle“ unten */
  const TABS = {}, MORE = {}, NOMORE = {}, BAR = {}, EXTRA = {}, TOP = {};

  const S = {
    theme: 'a', app: 'finance', view: 'app', device: 'phone', tab: 'home',
    stacks: {}, focusKeys: {}, scroll: new Map(), filter: {},
    hidden: new Set(), checked: new Set(), cats: {}, paid: new Set(), done: new Set(['t9']), shop: new Set(['s4', 's7']), read: new Set(),
    gone: new Set(), filed: new Set(), taskGone: new Set(), later: new Set(), folders: {}, planned: new Set(), dismissed: new Set(), applied: new Set(), sent: new Set(), extraTasks: [],
    recent: { paper: ['Nordlicht', 'Steuerbescheid', 'Nebenkosten 2025'] }, textPlus: false, contrast: false,
    navDepth: 0, busy: false, lastHash: '', sheetOpen: false, notesOpen: false,
  };
  const themeObj = () => THEMES.find(t => t.key === S.theme);
  const appObj = () => APPS.find(a => a.id === S.app);
  const stackKey = (tab = S.tab) => `${S.app}/${tab}`;
  const stack = (tab = S.tab) => (S.stacks[stackKey(tab)] ||= []);
  const isWide = () => appEl.clientWidth >= 900;
  const variant = () => getComputedStyle(appEl).getPropertyValue('--cs-theme-topbar-variant').trim() || 'default';
  const ms = name => { const v = getComputedStyle(appEl).getPropertyValue(name).trim(); return v.endsWith('ms') ? parseFloat(v) : parseFloat(v) * 1000 || 0; };
  const filt = key => (S.filter[`${S.app}/${key}`] ||= { q: '', chip: 'all', seg: null, searching: false });

  /* =================== Hash =================== */
  /* Routen-Arten: Kern (suggest, profil) plus was die App-Dateien unter routes melden */
  const ROUTES = {};
  const ROUTE_RE = /^([a-z]+):[\w%.-]+$|^profil$/;
  function parseHash(h) {
    const p = decodeURIComponent(h.replace(/^#/, '')).split('/').filter(Boolean);
    if (PROTO) { if (!APPS.some(a => a.id === p[0])) p.unshift('paper'); p.unshift(PROTO); p.splice(2, 0, 'app', 'phone'); }
    const theme = THEMES.some(t => t.key === p[0]) ? p[0] : 'a';
    const app = APPS.some(a => a.id === p[1]) ? p[1] : 'finance';
    const view = p[2] === 'kit' ? 'kit' : 'app';
    const device = p[3] === 'desktop' ? 'desktop' : 'phone';
    const tab = TABS[app].some(t => t.id === p[4]) ? p[4] : 'home';
    const routes = p.slice(5).filter(r => ROUTE_RE.test(r) && routeModelExists(r, app));
    return { theme, app, view, device, tab, routes };
  }
  const hashOf = (o = {}) => {
    const st = { theme: S.theme, app: S.app, view: S.view, device: S.device, tab: S.tab, routes: stack().map(e => e.route), ...o };
    if (PROTO) return `#${st.app}/${st.tab}${st.routes.map(r => '/' + r).join('')}`;
    return `#${st.theme}/${st.app}/${st.view}/${st.device}/${st.tab}${st.routes.map(r => '/' + r).join('')}`;
  };
  function hrefFor(route, tab) {
    if (tab) return hashOf({ tab, routes: tab === S.tab ? [] : stack(tab).map(e => e.route) });
    return hashOf({ routes: [...stack().map(e => e.route), route] });
  }
  function routeModelExists(r, app) {
    if (r === 'profil') return true;
    const [k, id] = r.split(':');
    if (k === 'suggest') return id === app && !!SUGGEST[app];
    const def = ROUTES[k];
    return !!def && def.apps.includes(app) && def.exists(id);
  }

  /* =================== Vorschläge (Agent) =================== */
  /* Ein Vorschlag ist eine normale Listenzeile: Vorher → Nachher, eine Zeile Begründung, Quelle antippbar.
     Übernehmen ist rückgängig machbar (Toast mit Widerrufen). Geld und Versand nur nach Bestätigungs-Sheet.
     Herkunft und Unsicherheit nur als Text („Vorschlag“, „unsicher, bitte prüfen“), nie als Symbol oder Prozentwert.
     Die Listen liefern die App-Dateien (suggest: { sub, intro, list }). */
  const SUGGEST = {};
  const suggestList = app => (SUGGEST[app] ? SUGGEST[app].list() : []);
  /* KI-Zustand (Runde 9 Phase C, „Energy“): Beim ersten Öffnen je App und Sitzung prüft die KI kurz („Vorschläge werden
     erstellt …“), dann steht die Zahl da. Überall als Text; E zeigt zusätzlich eine Lichtkante, nur solange sie arbeitet.
     ?ki=denkt hält den Zustand (Vorführung, Bögen). Gleiche Zeilenhöhe in beiden Zuständen, kein Layoutsprung. */
  const KI_HOLD = PARAMS.get('ki') === 'denkt';
  const KI_MS = 1800;
  /* KI-Ort (Runde 9, DE 1): je App ein Ort, an dem man sieht, dass die KI arbeitet (Paper „Fragen“, Omni Agent-Karte,
     Finance Vorschläge). cs.kiPlace(app, html) legt den Rahmen an, cs.kiRun(app, ms) startet die Arbeit (z. B. nach dem
     Absenden einer Frage), cs.kiThinking(app) fragt den Zustand ab. Text überall: Elemente mit [data-ki-busy] stehen
     nur während der Arbeit, [data-ki-done] nur danach. E zeigt dazu die Lichtkante, F eine leise, A bis D nur Text. */
  S.kiUntil = new Map(); S.kiTimer = {};
  function kiThinking(app) {
    if (KI_HOLD) return true;
    if (!S.kiUntil.has(app)) kiSchedule(app, KI_MS);
    return performance.now() < S.kiUntil.get(app);
  }
  function kiSchedule(app, ms) {
    S.kiUntil.set(app, performance.now() + ms);
    clearTimeout(S.kiTimer[app]);
    S.kiTimer[app] = setTimeout(() => kiReady(app), ms);
  }
  function kiRun(app, ms = KI_MS) {
    kiSchedule(app, ms);
    appEl.querySelectorAll(`.cs-ki[data-ki="${app}"]`).forEach(el => { el.classList.add('is-thinking'); el.classList.remove('is-ready'); el.setAttribute('aria-busy', 'true'); });
  }
  function kiPlace(app, html, o = {}) {
    const t = kiThinking(app);
    const style = o.radius ? ` style="--cs-ki-radius: ${o.radius}"` : '';
    return `<div class="cs-ki${o.cls ? ` ${o.cls}` : ''}${t ? ' is-thinking' : ''}" data-ki="${app}"${o.key ? ` data-ki-key="${o.key}"` : ''}${style}${t ? ' aria-busy="true"' : ''}><span class="cs-ki-edge" aria-hidden="true"></span>${html}</div>`;
  }
  function suggestEntry(app) {
    const n = suggestList(app).length;
    if (!n) return '';
    const thinking = kiThinking(app);
    const title = thinking ? 'Vorschläge werden erstellt …' : `${n} ${n === 1 ? 'Vorschlag' : 'Vorschläge'}`;
    const sub = thinking ? `${SUGGEST[app].thinking || 'Neue Einträge werden geprüft'}` : SUGGEST[app].sub;
    return `<div class="cs-ki cs-suggest-entry${thinking ? ' is-thinking' : ''}" data-ki="${app}"${thinking ? ' aria-busy="true"' : ''}><span class="cs-ki-edge" aria-hidden="true"></span>${group([row({ key: `suggest:${app}`, push: `suggest:${app}`, title, sub: `<span>${sub}</span>`, cls: 'cs-row--double' })])}</div>`;
  }
  function kiReady(app) {
    if (KI_HOLD || performance.now() < (S.kiUntil.get(app) || 0) - 30) return;
    let any = false;
    appEl.querySelectorAll(`.cs-ki.is-thinking[data-ki="${app}"]`).forEach(el => {
      any = true;
      if (el.classList.contains('cs-suggest-entry')) {
        const n = suggestList(app).length;
        const t = el.querySelector('.cs-row__title'), st = el.querySelector('.cs-row__subtitle');
        if (t) t.textContent = `${n} ${n === 1 ? 'Vorschlag' : 'Vorschläge'}`;
        if (st) st.innerHTML = `<span>${SUGGEST[app].sub}</span>`;
      }
      el.classList.remove('is-thinking'); el.classList.add('is-ready'); el.removeAttribute('aria-busy');
    });
    if (appEl.querySelector(`.cs-suggest-entry[data-ki="${app}"]`)) live(`${suggestList(app).length} Vorschläge bereit`);
    else if (any) live('Fertig');
  }
  function suggestCard(o) {
    const okLabel = o.consequential ? 'Prüfen' : 'Übernehmen';
    return `<li data-id="sg:${o.id}"><div class="cs-suggest">
      <div class="cs-suggest__head"><span class="cs-suggest__lead">${o.lead}</span><span class="cs-suggest__title">${o.title}</span>${o.value ? `<span class="cs-suggest__value">${o.value}</span>` : ''}</div>
      <p class="cs-suggest__change"><span class="cs-suggest__from">${o.from}</span>${I('arrowRight', 'cs-i cs-suggest__arrow')}<span class="cs-sr"> wird zu </span><span class="cs-suggest__to">${o.to}</span></p>
      <p class="cs-suggest__why"><span class="cs-suggest__origin${o.unsure ? ' cs-suggest__check' : ''}">${o.unsure ? 'Vorschlag, unsicher, bitte prüfen.' : 'Vorschlag.'}</span> ${o.why}</p>
      <a class="cs-suggest__src" href="${hrefFor(o.src.push)}" data-push="${o.src.push}" data-fk="src:${o.id}">${I(o.src.icon)}<span>${o.src.label}</span>${chev()}</a>
      <div class="cs-suggest__actions">${btn(okLabel, { kind: 'secondary cs-btn--accept', action: 'sg-ok', id: o.id, compact: true, fk: `btn:sg-ok:${o.id}` })}${o.edit || o.sheet ? btn('Ändern', { kind: 'quiet', action: 'sg-edit', id: o.id, compact: true, fk: `btn:sg-edit:${o.id}` }) : ''}${btn('Verwerfen', { kind: 'quiet cs-btn--muted', action: 'sg-no', id: o.id, compact: true, fk: `btn:sg-no:${o.id}` })}</div>
    </div></li>`;
  }

  /* =================== Seiten-Modelle =================== */
  /* Modell: { title, count, h1: 'bar'|'hero', html, sticky, results, footer, actions, wide } */
  /* Apps ohne Mehr-Tab (moreTab: false) öffnen das Mehr-Sheet über den Profilknopf */
  const profileBtn = () => NOMORE[S.app]
    ? `<button class="cs-icon-button" type="button" data-action="more" aria-haspopup="dialog" aria-expanded="false" aria-controls="cs-sheet" aria-label="Profil und mehr, ${D.person.name}" data-fk="btn:profil"><span class="cs-avatar" data-initials="${D.person.initials}" aria-hidden="true"></span></button>`
    : `<button class="cs-icon-button" type="button" data-push-btn="profil" aria-label="Profil, ${D.person.name}" data-fk="btn:profil"><span class="cs-avatar" data-initials="${D.person.initials}" aria-hidden="true"></span></button>`;

  function rootModel(app, tab) {
    const f = ROOTS[app][tab];
    const m = f();
    m.h1 = 'bar';
    m.actions = (m.actions || '') + profileBtn();
    return m;
  }

  /* Startseiten je App und Tab: aus den App-Dateien (roots) */
  const ROOTS = {};

  /* --------- Detailseiten --------- */
  function routeModel(route) {
    const [k, id] = route.split(':');
    return DETAILS[k](id);
  }
  const prose = paras => `<div class="cs-prose">${paras.map(p => `<p>${p}</p>`).join('')}</div>`;
  /* Detailseiten: Kern (suggest, profil) plus details der App-Dateien */
  const DETAILS = {
    suggest(app) {
      const cfg = SUGGEST[app];
      const items = suggestList(app);
      const easy = items.filter(o => !o.consequential);
      const head = items.length ? section(`${items.length} ${items.length === 1 ? 'Vorschlag' : 'Vorschläge'}`) : '';
      return {
        title: 'Vorschläge', h1: 'bar',
        /* Eine einzige Hauptaktion pro Ansicht: unten über der Tab-Leiste */
        footer: easy.length > 1 ? `${easy.length < items.length ? `<p class="cs-footer__hint">${items.length - easy.length === 1 ? '1 Vorschlag braucht' : `${items.length - easy.length} Vorschläge brauchen`} deine Prüfung</p>` : ''}${btn(`${easy.length} sichere übernehmen`, { kind: 'ink', action: 'sg-all', block: true, fk: 'btn:sg-all' })}` : '',
        html: items.length
          ? `<p class="cs-intro"><span>${cfg.intro}</span></p>${head}<ul class="cs-group cs-group--suggest" role="list">${items.map(suggestCard).join('')}</ul>${easy.length < items.length ? `<p class="cs-footnote">Zahlungen und Mails bestätigst du einzeln.</p>` : ''}`
          : `<div class="cs-empty" role="status">${I('checkCircle')}<p class="cs-empty__title">Alles erledigt</p><p>Neue Vorschläge erscheinen hier, sobald etwas Neues eintrifft.</p></div>`,
      };
    },
    profil() {
      return {
        title: 'Profil', h1: 'hero',
        html: `<div class="cs-hero"><span class="cs-avatar cs-avatar--lg" aria-hidden="true">${D.person.initials}</span><h1 class="cs-hero__title" tabindex="-1">${D.person.name}</h1><p class="cs-hero__sub">${D.person.mail}</p></div>
          ${kv([{ k: 'Haushalt', v: 'Lindner, 3 Personen' }, { k: 'Sprache', v: 'Deutsch' }, { k: 'Zahlen', v: `1${q("'")}234.50`, num: true }, { k: 'Mitteilungen', action: 'toast', id: 'Mitteilungen: im Entwurf nicht ausgebaut', v: 'Wichtige' }])}
          <div class="cs-after">${btn('Abmelden', { kind: 'danger-quiet', action: 'toast', id: 'Abmelden: im Entwurf nicht ausgebaut' })}</div>`,
      };
    },
  };

  /* =================== Seiten bauen =================== */
  const models = new WeakMap();
  function pageEl(model, depth, prevTitle) {
    const large = depth === 0 && model.h1 === 'bar' && variant() === 'large';
    const pid = nid('pg');
    const sec = document.createElement('section');
    sec.className = ['cs-page', large ? 'cs-page--large' : '', model.sticky ? 'cs-page--has-sticky' : '', model.h1 === 'hero' ? 'cs-page--detail' : '', depth > 0 ? 'cs-page--pushed' : ''].join(' ').replace(/\s+/g, ' ').trim();
    sec.setAttribute('aria-labelledby', `${pid}-h`);
    const a = appObj();
    const logo = `<span class="cs-logo" aria-hidden="true"><svg viewBox="0 0 24 24">${a.glyph}</svg></span>`;
    const count = model.count != null ? ` <span class="cs-count">${model.count}${sr(' Einträge')}</span>` : '';
    const titleText = `<span class="cs-topbar__text">${esc(depth > 0 ? model.bar || model.title : model.title)}</span>`;
    let bar;
    if (depth === 0 && !large) bar = `<h1 class="cs-topbar__title" id="${pid}-h" tabindex="-1">${logo}${titleText}${count}</h1>`;
    else if (depth > 0 && model.h1 === 'bar') bar = `<h1 class="cs-topbar__title cs-topbar__title--center" id="${pid}-h" tabindex="-1">${titleText}</h1>`;
    else bar = `<div class="cs-topbar__title cs-topbar__title--center cs-topbar__title--mirror" aria-hidden="true">${titleText}</div>`;
    const backLabel = prevTitle && prevTitle.length <= 14 ? prevTitle : 'Zurück';
    const back = depth > 0 ? `<button class="cs-back" type="button" data-action="back" aria-label="Zurück zu ${esc(prevTitle || 'vorher')}" data-fk="btn:back">${I('chevL')}<span>${esc(backLabel)}</span></button>` : '';
    /* Unterseiten: Knöpfe im Kopf nur über barActions (Paper: Suche wie in der echten App) */
    const actions = depth === 0 && !large ? model.actions || '' : depth > 0 ? model.barActions || '' : '';
    const largeRow = large ? `<div class="cs-largetitle">${logo}<h1 id="${pid}-h" tabindex="-1">${esc(model.title)}${count}</h1><div class="cs-topbar__actions">${model.actions || ''}</div></div>` : '';
    let html = model.html || '';
    if (model.h1 === 'hero') html = html.replace('class="cs-hero__title" tabindex="-1"', `class="cs-hero__title" id="${pid}-h" tabindex="-1"`);
    if (model.results) html += `<div class="cs-results" data-results>${model.results()}</div>`;
    sec.innerHTML = `<header class="cs-topbar"${large ? ' inert' : ''}><div class="cs-topbar__inner">${back}${bar}<div class="cs-topbar__actions">${actions}</div></div><div class="cs-progress" hidden><i></i></div></header>
      <div class="cs-scroll" data-scroll>${largeRow}${model.sticky ? `<div class="cs-sticky">${model.sticky}</div>` : ''}<div class="cs-content${model.wide ? ' cs-content--wide' : ''}">${html}</div></div>
      ${model.footer ? `<div class="cs-footer">${model.footer}</div>` : ''}`;
    markAccDup(sec);
    models.set(sec, model);
    return sec;
  }
  /* Nur eine Suche (Owner, Runde 9): tut ein Kopfknopf dasselbe wie der Knopf neben der Leiste (D: Glas-Suche, E: FAB),
     trägt er data-acc-dup; die Richtung blendet ihn aus, solange der Knopf unten sichtbar ist */
  function markAccDup(sec) {
    const kind = accessoryKind(), b = BAR[S.app] && BAR[S.app][kind];
    if (!b || (kind !== 'search' && kind !== 'fab')) return;
    const sel = b.tab ? `[data-tab="${b.tab}"]` : `[data-action="${b.action}"]`;
    sec.querySelectorAll(`.cs-topbar__actions ${sel}`).forEach(el => el.setAttribute('data-acc-dup', ''));
  }

  function mountPage(sec, key) {
    const sc = sec.querySelector('[data-scroll]');
    /* Bereich ohne Bedienelemente (Kalender-Tag): per Tastatur scrollbar machen */
    if (sc && !PROTO && !sc.querySelector('a[href], button, input, select, textarea, [tabindex]')) { sc.tabIndex = 0; sc.setAttribute('role', 'region'); sc.setAttribute('aria-label', models.get(sec)?.title || 'Inhalt'); }
    const topbar = sec.querySelector('.cs-topbar');
    const isLarge = sec.classList.contains('cs-page--large');
    const lt = sec.querySelector('.cs-largetitle');
    let raf = 0;
    const update = () => {
      raf = 0;
      sec.classList.toggle('is-scrolled', scY(sec) > 1);
      const tb = topbar.getBoundingClientRect().bottom;
      if (isLarge && lt) {
        const c = lt.getBoundingClientRect().bottom <= tb + 6;
        sec.classList.toggle('is-collapsed', c);
        topbar.inert = !c;
      } else { const hero = sec.querySelector('.cs-hero__title'); if (hero) sec.classList.toggle('is-collapsed', hero.getBoundingClientRect().bottom <= tb); }
    };
    sc.addEventListener('scroll', () => { if (!raf) raf = requestAnimationFrame(update); S.scroll.set(key, sc.scrollTop); }, { passive: true });
    sec._update = update;
    sec._key = key;
    const saved = S.scroll.get(key);
    if (inFlow(sec)) window.scrollTo(0, saved || 0); else if (saved) sc.scrollTop = saved;
    sec.querySelectorAll('.cs-chips').forEach(fadeChips);
    sizeResults(sec);
    requestAnimationFrame(update);
  }
  /* Ergebnisse mindestens so hoch, dass die angeheftete Leiste beim Filtern stehen bleiben kann */
  function sizeResults(sec) {
    const r = sec.querySelector('[data-results]'), st = sec.querySelector('.cs-sticky'), sc = sec.querySelector('[data-scroll]');
    if (!r || !st || !sc) return;
    const H = inFlow(sec) ? window.innerHeight - sec.querySelector('.cs-topbar').offsetHeight - (appEl.querySelector('.cs-tabbar')?.offsetHeight || 0) : sc.clientHeight;
    r.style.minHeight = `${Math.max(0, H - st.offsetHeight - parseFloat(getComputedStyle(sc).paddingBottom || 0))}px`;
  }
  /* VN 16: Chip-Reihen laufen rechts sichtbar aus (64 px), solange etwas abgeschnitten ist; links erst nach dem Scrollen.
     Gilt für alle .cs-chips der Shell und der Apps: beim Scrollen und nach jedem Neuaufbau (ein Frame später). */
  const fadeSet = c => {
    c.style.setProperty('--cs-fade-start', c.scrollLeft > 2 ? '24px' : '0px');
    c.style.setProperty('--cs-fade-end', c.scrollLeft + c.clientWidth >= c.scrollWidth - 2 ? '0px' : '64px');
  };
  const fadeChips = c => { fadeSet(c); };
  let fadeRaf = 0;
  const fadeAll = () => { if (fadeRaf) return; fadeRaf = requestAnimationFrame(() => { fadeRaf = 0; appEl.querySelectorAll('.cs-chips').forEach(fadeSet); }); };
  document.addEventListener('scroll', e => { if (e.target instanceof Element && e.target.classList.contains('cs-chips')) fadeSet(e.target); }, { capture: true, passive: true });
  new MutationObserver(fadeAll).observe(appEl, { childList: true, subtree: true });
  window.addEventListener('resize', fadeAll);

  const pageKey = (route, tab = S.tab) => `${S.app}/${tab}/${route || 'root'}`;
  const viewport = () => appEl.querySelector('.cs-viewport');
  const pages = () => [...viewport().querySelectorAll(':scope > .cs-page')];
  const topPage = () => pages().at(-1);

  function titleOf(route) { return route ? routeModel(route).title : rootModel(S.app, S.tab).title; }

  function buildTab({ fade } = {}) {
    const vp = viewport();
    vp.innerHTML = '';
    if (S.view === 'kit') {
      const sec = pageEl(kitModel(), 0, null);
      vp.appendChild(sec); mountPage(sec, `${S.app}/kit`); kitMount(sec);
      setDocTitle('Bausteine');
      return;
    }
    const st = stack();
    const chain = [{ route: null }, ...st];
    let prev = null;
    chain.forEach((e, i) => {
      const m = e.route ? routeModel(e.route) : rootModel(S.app, S.tab);
      const sec = pageEl(m, i, prev);
      prev = m.bar || m.title;
      if (i < chain.length - 1) { sec.classList.add(i === chain.length - 2 ? 'is-covered' : 'is-buried'); sec.inert = true; if (PROTO) sec.classList.add('is-frozen'); }
      else sec.classList.add('is-top');
      vp.appendChild(sec);
      mountPage(sec, pageKey(e.route));
    });
    if (fade) topPage().classList.add('is-fading-in');
    setDocTitle(prev);
  }
  function setDocTitle(t) { document.title = PROTO ? `${t} · ${appObj().name} · Entwurf ${S.theme.toUpperCase()}` : `${t} · ${appObj().name} · Designsprache ${themeObj().name}`; }

  /* =================== Navigation =================== */
  let ignorePop = false;
  function go(route, fk) {
    if (S.busy || !route) return;
    if (stack().at(-1)?.route === route) return;
    const st = stack();
    const prevTitle = (topPage() && (models.get(topPage())?.bar || models.get(topPage())?.title)) || '';
    st.push({ route, fk });
    S.navDepth++;
    history.pushState({ d: S.navDepth }, '', hashOf());
    S.lastHash = location.hash;
    animatePush(route, prevTitle);
  }
  /* Keinen Übergang starten, solange das Dokument noch nachrollt (Safari bricht Momentum sonst ab) */
  const momentum = () => PROTO && performance.now() - (S.lastScroll || 0) < 120;
  function animatePush(route, prevTitle) {
    const vp = viewport();
    const below = topPage();
    const sec = pageEl(routeModel(route), stack().length, prevTitle);
    const instant = momentum();
    if (instant) appEl.classList.add('cs-app--instant');
    freeze(below);
    sec.classList.add('is-offscreen', 'is-top');
    vp.appendChild(sec);
    mountPage(sec, pageKey(route));
    S.busy = true;
    /* Abschluss genau einmal; schnelles Zurück/Vor ruft ihn sofort auf (S.animDone) */
    const fin = () => { if (S.animDone !== fin) return; S.animDone = null; S.busy = false; appEl.classList.remove('cs-app--instant'); };
    S.animDone = fin;
    sec.getBoundingClientRect();
    requestAnimationFrame(() => {
      sec.classList.remove('is-offscreen');
      if (below) { below.classList.remove('is-top'); below.classList.add('is-covered'); below.inert = true; }
      pages().slice(0, -2).forEach(p => { p.classList.remove('is-covered'); p.classList.add('is-buried'); });
      /* Ohne Animation: Klasse erst entfernen, wenn der Endzustand berechnet ist (sonst startet der Übergang nachträglich, WebKit) */
      if (instant) { sec.getBoundingClientRect(); requestAnimationFrame(fin); }
    });
    const h = sec.querySelector('h1');
    if (h) h.focus({ preventScroll: true });
    setDocTitle(models.get(sec).title);
    if (!instant) setTimeout(fin, ms('--cs-motion-duration-push') + 30);
    updateTabbar();
  }
  function back({ gesture } = {}) {
    if (S.busy || !stack().length) return;
    const st = stack();
    const entry = st.pop();
    if (S.navDepth > 0) { S.navDepth--; ignorePop = true; history.back(); }
    else history.replaceState(null, '', hashOf());
    S.lastHash = hashOf();
    animatePop(entry, gesture);
  }
  /* Zurück ohne eigene Animation des Aufrufers; after(below) läuft, sobald die Seite darunter oben ist */
  function backThen(after) {
    const entry = stack().pop();
    if (S.navDepth > 0) { S.navDepth--; ignorePop = true; history.back(); } else history.replaceState(null, '', hashOf());
    S.lastHash = hashOf();
    animatePop(entry, false, after);
  }
  function animatePop(entry, gesture, after, instant) {
    const ps = pages();
    const top = ps.at(-1), below = ps.at(-2);
    if (!top || !below) { buildTab(); return; }
    S.busy = true;
    /* System hat den Übergang schon gezeigt (Randgeste in Safari): eigene Animation überspringen */
    instant = instant || momentum();
    if (instant) appEl.classList.add('cs-app--instant');
    freeze(top); unfreeze(below);
    below.classList.remove('is-covered', 'is-buried'); below.inert = false; below.classList.add('is-top');
    below.style.removeProperty('--cs-shade');
    const deeper = ps.at(-3);
    if (deeper) { deeper.classList.remove('is-buried'); deeper.classList.add('is-covered'); }
    top.classList.remove('is-top');
    top.classList.add('is-offscreen');
    top.inert = true;
    refreshPage(below);
    const fk = entry && entry.fk;
    const target = (fk && below.querySelector(`[data-fk="${CSS.escape(fk)}"]`)) || below.querySelector('h1');
    if (target) target.focus({ preventScroll: true });
    setDocTitle(models.get(below)?.title || '');
    const done = () => { if (S.animDone !== done) return; S.animDone = null; top.remove(); S.busy = false; appEl.classList.remove('cs-app--instant'); if (after && below.isConnected) after(below); };
    S.animDone = done;
    if (instant) { top.getBoundingClientRect(); requestAnimationFrame(done); }
    else setTimeout(done, (gesture ? ms('--cs-motion-duration-push') * .7 : ms('--cs-motion-duration-push')) + 30);
    updateTabbar();
  }
  /* Seite unter dem Stapel nach Zustandsänderung frisch rendern, Scroll und Fokus bleiben */
  function refreshPage(sec) {
    const m0 = models.get(sec);
    if (!m0 || S.view === 'kit') return;
    const idx = pages().indexOf(sec);
    const route = idx === 0 ? null : stack()[idx - 1]?.route;
    const m = route ? routeModel(route) : rootModel(S.app, S.tab);
    const content = sec.querySelector('.cs-content');
    const tmp = pageEl(m, idx, null);
    const nc = tmp.querySelector('.cs-content');
    content.innerHTML = nc.innerHTML;
    const ft = sec.querySelector('.cs-footer'), nft = tmp.querySelector('.cs-footer');
    if (ft && nft) ft.innerHTML = nft.innerHTML; else if (ft) ft.remove(); else if (nft) sec.querySelector('[data-scroll]').after(nft);
    sec.querySelectorAll('.cs-count').forEach((cnt, i) => { const ncnt = tmp.querySelectorAll('.cs-count')[i]; if (ncnt) cnt.innerHTML = ncnt.innerHTML; });
    /* Filter-Chips mit Zählern mitziehen, solange dort kein Fokus im Suchfeld liegt */
    const ch = sec.querySelector('.cs-sticky .cs-chips'), nch = tmp.querySelector('.cs-sticky .cs-chips');
    if (ch && nch) { const fk = ch.contains(document.activeElement) ? document.activeElement.getAttribute('data-fk') : null; const sl = ch.scrollLeft; ch.innerHTML = nch.innerHTML; ch.scrollLeft = sl; if (fk) ch.querySelector(`[data-fk="${CSS.escape(fk)}"]`)?.focus({ preventScroll: true }); }
    if (m.h1 === 'hero') sec.setAttribute('aria-labelledby', tmp.getAttribute('aria-labelledby'));
    models.set(sec, m);
    sec.querySelectorAll('.cs-chips').forEach(fadeChips);
    sec._update && sec._update();
  }
  function popToRoot() {
    const st = stack();
    if (!st.length || S.busy) return;
    const first = st[0];
    st.length = 1;
    const ps = pages();
    ps.slice(1, -1).forEach(p => p.remove());
    st.pop();
    S.navDepth = 0;
    history.replaceState(null, '', hashOf());
    S.lastHash = location.hash;
    animatePop(first, false);
  }
  function selectTab(tab) {
    if (S.busy) return;
    if (tab === S.tab) {
      if (stack().length) return popToRoot();
      (inFlow(topPage()) ? window : topPage().querySelector('[data-scroll]')).scrollTo({ top: 0, behavior: RM.matches ? 'auto' : 'smooth' });
      return;
    }
    S.tab = tab;
    S.navDepth = 0;
    history.replaceState(null, '', hashOf());
    S.lastHash = location.hash;
    const was = appEl.querySelector('.cs-main > .cs-tabbar .cs-tab[aria-current="page"]')?.getBoundingClientRect();
    buildTab({ fade: true });
    updateTabbar();
    /* Nur beim Tab-Wechsel per Tipp: kurze Auswahl-Bewegung, die das Theme wählen kann (D: Linse gleitet vom alten
       Tab herüber, --cs-lens-from = Versatz in px) */
    const at = appEl.querySelector('.cs-tabbar .cs-tab[aria-current="page"]');
    if (at) { if (was) at.style.setProperty('--cs-lens-from', `${Math.round(was.left - at.getBoundingClientRect().left)}px`); at.classList.add('is-selecting'); setTimeout(() => at.classList.remove('is-selecting'), 520); }
  }

  addEventListener('popstate', ev => {
    if (ignorePop) { ignorePop = false; S.lastHash = location.hash; return; }
    const n = parseHash(location.hash);
    S.lastHash = location.hash;
    /* Übergang läuft noch (schnelles Zurück/Vor): synchron abschließen und aus dem Hash neu aufbauen, nie eine leere Seite */
    if (S.busy) { const f = S.animDone; S.animDone = null; if (f) { S.animDone = f; f(); } S.busy = false; applyState(n); render(); return; }
    const cur = stack().map(e => e.route);
    const same = n.theme === S.theme && n.app === S.app && n.view === S.view && n.device === S.device && n.tab === S.tab;
    if (same && n.routes.length === cur.length - 1 && n.routes.every((r, i) => r === cur[i])) {
      S.navDepth = Math.max(0, S.navDepth - 1);
      const e = stack().pop();
      return animatePop(e, false, null, ev.hasUAVisualTransition === true);
    }
    if (same && n.routes.length === cur.length + 1 && cur.every((r, i) => r === n.routes[i])) {
      const prevTitle = models.get(topPage())?.bar || models.get(topPage())?.title;
      stack().push({ route: n.routes.at(-1) });
      S.navDepth++;
      return animatePush(n.routes.at(-1), prevTitle);
    }
    applyState(n); render();
  });
  addEventListener('hashchange', () => {
    if (location.hash === S.lastHash) return;
    const n = parseHash(location.hash);
    S.lastHash = location.hash;
    applyState(n); render();
  });
  function applyState(n) {
    Object.assign(S, { theme: n.theme, app: n.app, view: n.view, device: n.device, tab: n.tab });
    S.stacks[stackKey()] = n.routes.map(route => ({ route }));
  }

  /* =================== Shell =================== */
  /* Zahl oder Funktion (Badges an Tabs, Kacheln, Mehr-Tab) */
  const val = x => (typeof x === 'function' ? x() : x) || 0;
  /* Badge am Mehr-Tab: bar.moreBadge der App, sonst Summe der Kachel-Badges */
  function moreBadge() {
    const b = BAR[S.app] && BAR[S.app].moreBadge;
    if (b != null) return val(b);
    return (MORE[S.app] || []).reduce((s, m) => s + (Number(val(m.badge)) || 0), 0);
  }
  function tabbarHtml() {
    const tabs = TABS[S.app];
    const dup = accessoryKind() === 'fab' && BAR[S.app] && BAR[S.app].fab && BAR[S.app].fab.tab;
    return `<nav class="cs-tabbar${accessoryHtml() ? ' cs-tabbar--acc' : ''}" aria-label="Hauptnavigation">${tabs.map(t => {
      const b = t.badge ? t.badge() : 0;
      return `<a class="cs-tab" href="${hrefFor(null, t.id)}" data-tab="${t.id}" data-fk="tab:${t.id}"${t.id === S.tab ? ' aria-current="page"' : ''}${t.id === dup && t.id !== S.tab ? ' data-dup' : ''}><span class="cs-tab__icon">${I(t.icon)}${b ? `<span class="cs-badge" aria-hidden="true">${b}</span>` : ''}</span><span class="cs-tab__label">${t.label}${b ? sr(`, ${b} neu`) : ''}</span></a>`;
    }).join('')}${NOMORE[S.app] ? '' : (() => { const b = moreBadge(); return `<button class="cs-tab" type="button" data-action="more" aria-haspopup="dialog" aria-expanded="false" aria-controls="cs-sheet" data-fk="tab:more"><span class="cs-tab__icon">${I('ellipsis')}${b ? `<span class="cs-badge" aria-hidden="true">${b}</span>` : ''}</span><span class="cs-tab__label">Mehr${b ? sr(`, ${b} neu`) : ''}</span></button>`; })()}${accOutside() ? '' : accessoryHtml()}</nav>${accOutside() ? accessoryHtml() : ''}`;
  }
  /* Runde 9 Phase C: Knopf neben der schwebenden Leiste. Die Richtung wählt per Token --cs-v-accessory, was er ist:
     search (D: runde Glas-Suche wie iOS 26), fab (E: FAB 56/r16 wie M3 Expressive), sonst keiner. Was er tut, meldet
     die App (bar.search, bar.fab). Ein Tab, den der FAB schon abdeckt, blendet E aus (data-dup). */
  function accessoryKind() { return getComputedStyle(appEl).getPropertyValue('--cs-v-accessory').trim(); }
  /* D: die Glas-Suche steht neben der Leiste statt in ihr. Ein backdrop-filter in einem Element mit backdrop-filter
     sieht nur dessen Inhalt (Backdrop Root), die Suche wäre sonst nicht unscharf. Lage: directions/glas.css. */
  function accOutside() { return accessoryKind() === 'search'; }
  function accessoryHtml() {
    const kind = accessoryKind(), b = BAR[S.app] && BAR[S.app][kind];
    if (!b || (kind !== 'search' && kind !== 'fab')) return '';
    const attrs = b.tab ? `href="${hrefFor(null, b.tab)}" data-tab="${b.tab}"` : `type="button" data-action="${b.action}"`;
    const tag = b.tab ? 'a' : 'button';
    return `<${tag} class="cs-tabbar__acc cs-tabbar__acc--${kind}" ${attrs} aria-label="${esc(b.label)}" data-fk="acc:${kind}">${I(b.icon)}<span class="cs-tabbar__acc-label" aria-hidden="true">${esc(b.short || b.label)}</span></${tag}>`;
  }
  function sidenavHtml() {
    const a = appObj();
    return `<nav class="cs-sidenav" aria-label="Hauptnavigation"><div class="cs-sidenav__brand"><span class="cs-logo" aria-hidden="true"><svg viewBox="0 0 24 24">${a.glyph}</svg></span>${a.name}</div>
      ${TABS[S.app].map(t => { const b = t.badge ? t.badge() : 0; return `<a class="cs-sidenav__item" href="${hrefFor(null, t.id)}" data-tab="${t.id}" data-fk="side:${t.id}"${t.id === S.tab ? ' aria-current="page"' : ''}>${I(t.icon)}<span>${t.label}</span>${b ? `<span class="cs-sidenav__count">${b}${sr(' neu')}</span>` : ''}</a>`; }).join('')}
      <div class="cs-sidenav__head" aria-hidden="true">Mehr</div>
      ${MORE[S.app].map(m => { const b = val(m.badge); return `<button class="cs-sidenav__item" type="button" data-action="toast" data-id="${m.label}: im Entwurf nicht ausgebaut" data-fk="side:${m.label}">${I(m.icon)}<span>${m.label}</span>${b ? `<span class="cs-sidenav__count">${b}${sr(' neu')}</span>` : ''}</button>`; }).join('')}
      ${PROTO ? `<div class="cs-sidenav__head" aria-hidden="true">Entwurf</div>${protoSwitchHtml(true)}` : ''}
      <button class="cs-sidenav__me" type="button" data-push-btn="profil" data-fk="side:me"><span class="cs-avatar" data-initials="${D.person.initials}" aria-hidden="true"></span><span>${D.person.name}</span>${sr(', Profil')}</button></nav>`;
  }
  /* Prototyp: dezenter Weg zurück zum Vergleich, Richtung wechseln (behält App und Sicht), App wechseln */
  function protoSwitchHtml(side) {
    const seg = (label, items) => `<div class="cs-protoswitch__row"><span class="cs-protoswitch__label" aria-hidden="true">${label}</span><div class="cs-protoswitch__seg" role="group" aria-label="${label}">${items}</div></div>`;
    const apps = PROTO_APPS.map(id => { const a = APPS.find(x => x.id === id); return `<button type="button" data-action="proto-app" data-id="${id}" aria-pressed="${id === S.app}" data-fk="proto:app:${id}"><span class="cs-logo cs-logo--xs" aria-hidden="true" data-cs-theme="${themeObj().id}" data-cs-app="${id}"><svg viewBox="0 0 24 24">${a.glyph}</svg></span>${a.name}</button>`; }).join('');
    const dirs = THEMES.map(t => `<button type="button" data-action="proto-dir" data-id="${t.key}" aria-pressed="${t.key === S.theme}" data-fk="proto:dir:${t.key}"><b>${t.key.toUpperCase()}</b> ${t.name}</button>`).join('');
    const fs = document.fullscreenEnabled ? `<button class="cs-protoswitch__link" type="button" data-action="proto-fullscreen" data-fk="proto:fs">${I('maximize')}<span>Vollbild</span></button>` : '';
    const brands = Object.values(PLATFORM).map(p => `<button type="button" data-action="proto-brand" data-id="${p.name}" aria-pressed="${p.name === BRAND}" data-fk="proto:brand:${p.name}">${p.name}</button>`).join('');
    /* Installiert (Standalone) liegen andere Richtungen und der Vergleich außerhalb des Scopes: dort nur ein Hinweis */
    const out = STANDALONE
      ? `<p class="cs-protoswitch__note">Andere Richtungen und den Vergleich öffnest du im Browser.</p>`
      : `${seg('Richtung', dirs).replace('cs-protoswitch__seg"', `cs-protoswitch__seg${THEMES.length > 3 ? ' cs-protoswitch__seg--grid' : ''}"`)}<div class="cs-protoswitch__links"><a class="cs-protoswitch__link" href="../index.html" data-fk="proto:back">${I('chevL')}<span>Zurück zum Vergleich</span></a>${fs}</div>`;
    const farben = FARBEN.map(f => `<button type="button" data-action="proto-farbe" data-id="${f.id}" data-farbe="${f.id}" aria-pressed="${f.id === FARBE}" data-fk="proto:farbe:${f.id}">${f.label}</button>`).join('');
    /* Glas-Schalter nur, wenn die Richtung Glas zeigt (Safari kennt „Transparenz reduzieren“ nicht) */
    const hasGlass = getComputedStyle(appEl).getPropertyValue('--cs-v-chrome').trim() === 'glass';
    const glas = hasGlass ? seg('Glas', GLAS.map(g => `<button type="button" data-action="proto-glas" data-id="${g.id}" data-glas="${g.id}" aria-pressed="${g.id === GLASS}" data-fk="proto:glas:${g.id}">${g.label}</button>`).join('')) : '';
    return `<div class="cs-protoswitch${side ? ' cs-protoswitch--side' : ''}">${seg('App', apps)}${seg('Farbe', farben)}${glas}${seg('Marke', brands)}${out}</div>`;
  }
  function protoChrome() {
    /* Statusleiste in Leistenfarbe; meta, Manifest und html-Hintergrund tragen denselben Wert */
    let bg = getComputedStyle(appEl).getPropertyValue('--cs-topbar-bg').trim() || getComputedStyle(appEl).getPropertyValue('--cs-neutral-page').trim();
    /* berechnete Farben (color-mix, Richtung E) für meta theme-color in rgb auflösen */
    if (!/^(#|rgb)/.test(bg)) { const pr = document.createElement('i'); pr.style.cssText = `position:absolute;visibility:hidden;background-color:${bg}`; appEl.append(pr); bg = getComputedStyle(pr).backgroundColor; pr.remove(); }
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', bg);
    document.documentElement.style.background = bg;
  }
  /* Lange Kachelwörter mit weichem Trennzeichen: WebKit trennt Deutsch nicht überall selbst (Notumbruch bei 79 px) */
  const tileWord = w => w.replace(/^(Aufbe)(wahrung)$/, '$1\u00AD$2').replace(/^(Einstel)(lungen)$/, '$1\u00AD$2').replace(/^(Benach)(richtigungen)$/, '$1\u00AD$2');
  function sheetHtml() {
    return `<div class="cs-sheet-layer" data-kind="more" hidden><div class="cs-scrim" data-action="sheet-close"></div><div class="cs-sheet__snap" aria-hidden="true"></div>
      <div class="cs-sheet" id="cs-sheet" role="dialog" aria-modal="true" aria-labelledby="cs-sheet-title" tabindex="-1">
        <div class="cs-sheet__grab" aria-hidden="true"><span></span></div>
        <div class="cs-sheet__head"><h2 id="cs-sheet-title" tabindex="-1">Mehr</h2>${platformMark()}<button class="cs-icon-button" type="button" data-action="sheet-close" aria-label="Schließen" data-fk="btn:sheetclose">${I('x')}</button></div>
        <div class="cs-sheet__body">
          ${TOP[S.app] ? `<div class="cs-sheet__top">${TOP[S.app]()}</div>` : ''}
          <ul class="cs-tiles" role="list">${MORE[S.app].map(m => { const b = val(m.badge); return `<li><button class="cs-tile" type="button" data-action="${m.action || 'tile'}" data-id="${m.id || m.label}" data-fk="tile:${m.label}"><span class="cs-tile__glyph">${I(m.icon, 'cs-i cs-tile__icon')}${b ? `<span class="cs-badge" aria-hidden="true">${b}</span>` : ''}</span><span class="cs-tile__label">${tileWord(m.label)}${b ? sr(`, ${b}`) : ''}</span></button></li>`; }).join('')}</ul>
          ${EXTRA[S.app] ? `<div class="cs-sheet__extra">${EXTRA[S.app]()}</div>` : ''}
          ${group([
            TOP[S.app] ? '' : row({ key: 'more:profil', action: 'sheet-profile', lead: `<span class="cs-avatar" aria-hidden="true">${D.person.initials}</span>`, title: D.person.name, sub: `<span>${D.person.mail}</span>`, cls: 'cs-row--double', trail: chev() }),
            row({ key: 'more:settings', action: 'tile', id: 'Einstellungen', lead: I('sliders', 'cs-i cs-row__icon'), liCls: 'cs-li--icon', title: 'Einstellungen', trail: chev() }),
            row({ key: 'more:help', action: 'tile', id: 'Hilfe', lead: I('help', 'cs-i cs-row__icon'), liCls: 'cs-li--icon', title: 'Hilfe und Feedback', trail: chev() }),
          ])}
          ${PROTO ? protoSwitchHtml() : ''}
        </div>
      </div></div>`;
  }
  function render() {
    const a = appObj(), t = themeObj();
    const fkBefore = appEl.contains(document.activeElement) ? document.activeElement.getAttribute('data-fk') : null;
    if (viewport()) pages().forEach(p => p._key && S.scroll.set(p._key, scY(p)));
    appEl.setAttribute('data-cs-theme', t.id);
    appEl.setAttribute('data-cs-app', a.id);
    if (BRAND !== 'castillo') appEl.setAttribute('data-cs-brand', BRAND);
    appEl.classList.toggle('cs-app--no-tabbar', S.view === 'kit');
    appEl.classList.toggle('cs-app--contrast', S.contrast);
    if (S.textPlus) document.documentElement.style.fontSize = '19px'; else if (document.documentElement.style.fontSize === '19px') document.documentElement.style.fontSize = '';
    if (frame) frame.className = `mk-device mk-device--${S.device}`;
    appEl.innerHTML = `<div class="cs-shell">${S.view === 'kit' ? '' : sidenavHtml()}<div class="cs-main"><${PROTO ? 'main' : 'div'} class="cs-viewport" id="cs-main" tabindex="-1"></${PROTO ? 'main' : 'div'}>${S.view === 'kit' ? '' : tabbarHtml()}</div></div>
      <div class="cs-toast-layer"><div class="cs-toast" id="cs-toast">${I('checkCircle')}<span class="cs-toast__msg"></span><button class="cs-toast__action" type="button" hidden data-fk="btn:toast"></button></div></div>
      <div class="cs-sr" role="status" aria-live="polite" id="cs-live"></div>
      ${S.view === 'kit' ? '' : sheetHtml()}
      ${S.view === 'kit' ? '' : `<div class="cs-sheet-layer" data-kind="confirm" hidden><div class="cs-scrim" data-action="sheet-close"></div><div class="cs-sheet cs-sheet--confirm" id="cs-confirm" role="dialog" aria-modal="true" aria-labelledby="cs-confirm-title" tabindex="-1"><div class="cs-sheet__grab" aria-hidden="true"><span></span></div><div class="cs-sheet__head"><h2 id="cs-confirm-title"></h2></div><div class="cs-sheet__body"></div></div></div>
      <div class="cs-menu-layer" hidden><div class="cs-menu__scrim"></div><div class="cs-menu__preview" aria-hidden="true"></div><div class="cs-menu" role="menu"></div></div>`}`;
    S.sheetOpen = false; S.menuOpen = false; SH.L = null;
    buildTab();
    S.lastHash = hashOf();
    if (location.hash !== S.lastHash) history.replaceState(history.state, '', S.lastHash);
    if (!PROTO) renderMock(); else protoChrome();
    if (fkBefore) { const el = appEl.querySelector(`[data-fk="${CSS.escape(fkBefore)}"]`); if (el && !el.closest('[inert]')) el.focus({ preventScroll: true }); }
  }
  function updateTabbar() {
    const tb = appEl.querySelector('.cs-main > .cs-tabbar');
    if (tb) { const n = document.createElement('div'); n.innerHTML = tabbarHtml(); const [nt, na] = [...n.children]; const f = document.activeElement?.getAttribute('data-fk'); appEl.querySelector('.cs-main > .cs-tabbar__acc')?.remove(); tb.replaceWith(nt); if (na) nt.after(na); if (f && (f.startsWith('tab:') || f.startsWith('acc:'))) appEl.querySelector(`[data-fk="${f}"]`)?.focus({ preventScroll: true }); }
    const sn = appEl.querySelector('.cs-sidenav');
    if (sn) sn.querySelectorAll('[data-tab]').forEach(x => { if (x.dataset.tab === S.tab) x.setAttribute('aria-current', 'page'); else x.removeAttribute('aria-current'); x.href = hrefFor(null, x.dataset.tab); });
  }

  /* =================== Toast =================== */
  const T = { timer: 0, left: 0, started: 0, undo: null, paused: false };
  function toast(msg, { action, onAction, icon: ic = 'checkCircle' } = {}) {
    const el = appEl.querySelector('#cs-toast');
    if (!el) return;
    el.querySelector('.cs-toast__msg').textContent = msg;
    el.querySelector('svg').outerHTML = I(ic);
    const b = el.querySelector('.cs-toast__action');
    b.hidden = !action; b.textContent = action || '';
    T.undo = onAction || null;
    appEl.querySelector('#cs-live').textContent = msg + (action ? `. ${action} mit Strg oder Cmd plus Z.` : '');
    /* über einem Fuß-Knopf der obersten Seite anzeigen, nie darüber */
    const ft = topPage()?.querySelector('.cs-footer');
    appEl.style.setProperty('--cs-toast-lift', ft ? `${ft.offsetHeight}px` : '0px');
    el.classList.add('is-on');
    T.left = action ? 8000 : 4000;
    startToastTimer();
  }
  function startToastTimer() { clearTimeout(T.timer); T.started = Date.now(); T.timer = setTimeout(hideToast, T.left); }
  function pauseToast() { if (!T.started) return; clearTimeout(T.timer); T.left -= Date.now() - T.started; T.started = 0; }
  function hideToast() {
    const el = appEl.querySelector('#cs-toast');
    if (!el) return;
    if (el.contains(document.activeElement)) { const t = topPage()?.querySelector('h1'); t && t.focus({ preventScroll: true }); }
    el.classList.remove('is-on'); T.undo = null; T.started = 0;
  }
  appEl.addEventListener('pointerenter', e => { if (e.target.closest?.('.cs-toast')) pauseToast(); }, true);
  appEl.addEventListener('pointerleave', e => { if (e.target.classList?.contains('cs-toast') && appEl.querySelector('.cs-toast.is-on') && !T.started) startToastTimer(); }, true);
  appEl.addEventListener('focusin', e => { if (e.target.closest('.cs-toast')) pauseToast(); });
  appEl.addEventListener('focusout', e => { if (e.target.closest('.cs-toast') && !e.relatedTarget?.closest?.('.cs-toast') && appEl.querySelector('.cs-toast.is-on') && !T.started) startToastTimer(); });
  function runUndo() { const f = T.undo; hideToast(); if (f) f(); }

  /* =================== Sheets: „Mehr“ (Rasten 50/92 %) und Bestätigen (Inhaltshöhe) =================== */
  const SH = { y: 0, H: 0, med: 0, trigger: null, L: null, kind: 'more', onOk: null };
  const layer = () => SH.L || appEl.querySelector('.cs-sheet-layer');
  const sheetEl = () => layer().querySelector('.cs-sheet');
  function setSheetY(y, scrim = true) {
    const sh = sheetEl();
    SH.y = y;
    sh.style.transform = `translateY(${y}px)`;
    const span = SH.kind === 'more' ? Math.max(1, SH.H - SH.med) : Math.max(1, SH.H);
    if (scrim) layer().querySelector('.cs-scrim').style.opacity = String(Math.max(0, Math.min(1, (SH.H - y) / span)));
  }
  function openSheet(trigger, kind = 'more') {
    if (S.sheetOpen || S.menuOpen) return;
    const L = appEl.querySelector(`.cs-sheet-layer[data-kind="${kind}"]`); if (!L) return;
    SH.L = L; SH.kind = kind; SH.trigger = trigger;
    L.hidden = false;
    const sh = L.querySelector('.cs-sheet');
    /* Jedes Öffnen beginnt oben: ein beim letzten Mal (per Tab-Taste oder Wisch) gescrollter Inhalt würde sonst die
       mittlere Raste verfälschen (erste Kachelreihe oberhalb der Sheet-Kante) */
    const body = sh.querySelector('.cs-sheet__body'); if (body) body.scrollTop = 0;
    appEl.querySelector('.cs-shell').inert = true;
    mkInert(true);
    S.sheetOpen = true;
    if (kind === 'more') trigger?.setAttribute('aria-expanded', 'true');
    if (PROTO && !isWide()) {
      /* Prototyp: Sheet als Scroll-Snap-Container (natives Scrollen mit 120 Hz und Momentum statt Pointer-JS) */
      L.classList.add('cs-sheet-layer--snap');
      L.scrollTop = 0;
      const max = L.scrollHeight - L.clientHeight;
      /* Mittlere Raste: Kopf und erste Kachelreihe mit Beschriftung plus 16 px sichtbar */
      SH.snap = kind === 'more' ? Math.min(max, Math.max(0, sh.offsetTop - L.clientHeight + moreVisible(sh))) : max;
      const mk = L.querySelector('.cs-sheet__snap'); if (mk && kind === 'more') mk.style.top = `${SH.snap}px`;
      L.querySelector('.cs-scrim').style.opacity = '0';
      /* Runde 9 (VN 3): „Mehr“ öffnet in der grossen Stufe (alles auf einen Blick wie heute); die mittlere Raste bleibt
         zum Herunterziehen */
      requestAnimationFrame(() => { L.classList.add('is-open'); L.scrollTo({ top: max, behavior: RM.matches ? 'auto' : 'smooth' }); });
      (sh.querySelector('#cs-sheet-title') || sh).focus({ preventScroll: true });
      return;
    }
    if (isWide()) {
      sh.style.transform = '';
      requestAnimationFrame(() => L.classList.add('is-open'));
      L.querySelector('.cs-scrim').style.opacity = '1';
    } else {
      SH.H = L.clientHeight - sh.offsetTop; SH.med = kind === 'more' ? Math.max(0, SH.H - moreVisible(sh)) : 0;
      sh.classList.add('is-dragging'); L.classList.add('is-dragging');
      setSheetY(SH.H);
      sh.getBoundingClientRect();
      sh.classList.remove('is-dragging'); L.classList.remove('is-dragging');
      /* Bausteine-Kit (Mock im Rahmen): mittlere Raste wie bisher; die Prototypen öffnen „Mehr“ gross (oben) */
      requestAnimationFrame(() => { L.classList.add('is-open'); setSheetY(SH.med); });
    }
    (sh.querySelector('#cs-sheet-title') || sh).focus({ preventScroll: true });
  }
  function moreVisible(sh) {
    const t = sh.querySelector('.cs-tiles > li');
    return t ? Math.max(120, Math.round(t.getBoundingClientRect().bottom - sh.getBoundingClientRect().top + 16)) : Math.round(innerHeight * 0.5);
  }
  function closeSheet({ restore = true } = {}) {
    if (!S.sheetOpen) return;
    const L = layer();
    S.sheetOpen = false;
    L.classList.remove('is-open');
    const snap = L.classList.contains('cs-sheet-layer--snap');
    if (snap) L.scrollTo({ top: 0, behavior: RM.matches ? 'auto' : 'smooth' });
    else if (!isWide()) setSheetY(SH.H); else L.querySelector('.cs-scrim').style.opacity = '0';
    appEl.querySelector('.cs-shell').inert = false;
    mkInert(false);
    if (SH.kind === 'more') {
      const t = appEl.querySelector('.cs-tabbar [data-action="more"]') || (SH.trigger && appEl.contains(SH.trigger) ? SH.trigger : null);
      t?.setAttribute('aria-expanded', 'false');
      if (restore) (t || SH.trigger)?.focus({ preventScroll: true });
    } else if (restore) {
      const t = SH.trigger && appEl.contains(SH.trigger) && !SH.trigger.closest('[inert]') ? SH.trigger : topPage()?.querySelector('h1');
      t?.focus({ preventScroll: true });
    }
    SH.onOk = null;
    setTimeout(() => { if (!S.sheetOpen || SH.L !== L) { L.hidden = true; L.classList.remove('cs-sheet-layer--snap'); } }, snap ? 420 : ms('--cs-motion-duration-sheet'));
  }
  function settleSheet(v) {
    let target;
    if (SH.kind !== 'more') target = v > 0.5 || SH.y > SH.H * 0.4 ? SH.H : 0;
    else if (v > 1.5) target = SH.H; /* kräftiger Wisch nach unten schliesst auch aus der grossen Stufe */
    else if (v > 0.5) target = SH.y < SH.med - 10 ? SH.med : SH.H;
    else if (v < -0.5) target = 0;
    else target = [0, SH.med, SH.H].reduce((a, b) => Math.abs(b - SH.y) < Math.abs(a - SH.y) ? b : a);
    if (target === SH.H) return closeSheet();
    setSheetY(target);
  }
  function sheetDrag(startY) {
    const sh = sheetEl(), L = layer();
    const y0 = SH.y; const samples = [{ t: performance.now(), y: startY }]; /* Startpunkt zählt mit: auch ein einzelner Zug hat eine Geschwindigkeit */
    sh.classList.add('is-dragging'); L.classList.add('is-dragging');
    return {
      move(cy) {
        let y = y0 + (cy - startY);
        if (y < 0) y = y * 0.3;
        setSheetY(y);
        const t = performance.now(); samples.push({ t, y: cy });
        while (samples.length > 2 && t - samples[0].t > 80) samples.shift();
      },
      end() {
        sh.classList.remove('is-dragging'); L.classList.remove('is-dragging');
        let v = 0;
        if (samples.length > 1) { const a = samples[0], b = samples.at(-1); v = (b.y - a.y) / Math.max(1, b.t - a.t); }
        if (SH.y < 0) SH.y = Math.max(SH.y, -1);
        settleSheet(v);
      },
    };
  }
  appEl.addEventListener('pointerdown', e => {
    if (!S.sheetOpen || isWide() || PROTO) return;
    const h = e.target.closest('.cs-sheet__grab, .cs-sheet__head');
    if (!h || e.target.closest('button')) return;
    /* Kein Markieren beim Ziehen: eine Textauswahl unter dem Griff startet in WebKit sonst Drag-and-drop (pointercancel) */
    e.preventDefault(); getSelection()?.removeAllRanges();
    const d = sheetDrag(e.clientY);
    h.setPointerCapture?.(e.pointerId);
    const mv = ev => d.move(ev.clientY);
    const up = () => { h.removeEventListener('pointermove', mv); h.removeEventListener('pointerup', up); h.removeEventListener('pointercancel', up); d.end(); };
    h.addEventListener('pointermove', mv); h.addEventListener('pointerup', up); h.addEventListener('pointercancel', up);
  });
  /* Aus dem Inhalt ziehen, wenn er oben steht (Touch) */
  appEl.addEventListener('touchstart', e => {
    if (!S.sheetOpen || isWide() || PROTO) return;
    const body = e.target.closest('.cs-sheet__body');
    if (!body || e.target.closest('input, textarea')) return;
    const sy = e.touches[0].clientY, sx = e.touches[0].clientX;
    let d = null, decided = false;
    const mv = ev => {
      const cy = ev.touches[0].clientY, dy = cy - sy;
      if (!decided) {
        if (Math.abs(dy) < 6 && Math.abs(ev.touches[0].clientX - sx) < 6) return;
        decided = true;
        if ((dy > 0 && body.scrollTop <= 0) || (dy < 0 && SH.y > 1)) d = sheetDrag(sy);
      }
      if (d) { ev.preventDefault(); d.move(cy); }
    };
    const end = () => { body.removeEventListener('touchmove', mv); body.removeEventListener('touchend', end); body.removeEventListener('touchcancel', end); if (d) d.end(); };
    body.addEventListener('touchmove', mv, { passive: false }); body.addEventListener('touchend', end); body.addEventListener('touchcancel', end);
  }, { passive: true });

  /* Snap-Sheet: Scrim folgt dem Scrollstand; ganz nach unten geschoben = geschlossen */
  appEl.addEventListener('scroll', e => {
    const L = e.target;
    if (!L.classList || !L.classList.contains('cs-sheet-layer--snap')) return;
    L.querySelector('.cs-scrim').style.opacity = String(Math.max(0, Math.min(1, L.scrollTop / Math.max(1, SH.snap || 1))));
    clearTimeout(SH.snapTimer);
    SH.snapTimer = setTimeout(() => { if (S.sheetOpen && SH.L === L && L.scrollTop < 8) closeSheet(); }, 160);
  }, { capture: true, passive: true });

  /* Bestätigen: folgenreiche Aktionen (Geld, Versand) und Ändern vor dem Übernehmen */
  function listSheet(title, html, trigger) {
    const L = appEl.querySelector('.cs-sheet-layer[data-kind="confirm"]'); if (!L) return;
    L.querySelector('#cs-confirm-title').textContent = title;
    L.querySelector('.cs-sheet__body').innerHTML = html;
    openSheet(trigger, 'confirm');
    SH.onOk = null;
  }
  function confirmSheet(o, trigger, onOk, focusField) {
    const L = appEl.querySelector('.cs-sheet-layer[data-kind="confirm"]'); if (!L) return;
    L.querySelector('#cs-confirm-title').textContent = o.title;
    L.querySelector('.cs-sheet__body').innerHTML = `${o.rows ? kv(o.rows) : ''}
      ${(o.fields || []).map(f => `<div class="cs-field"><label for="cf-${f.id}">${f.label}</label>${f.area ? `<textarea id="cf-${f.id}" rows="4" data-cf="${f.id}">${esc(f.value)}</textarea>` : `<input id="cf-${f.id}" data-cf="${f.id}" value="${esc(f.value)}"${f.inputmode ? ` inputmode="${f.inputmode}"` : ''} autocomplete="off">`}</div>`).join('')}
      ${o.note ? `<p class="cs-note">${I('info')}<span>${o.note}</span></p>` : ''}
      <div class="cs-actions cs-confirm__actions">${btn(o.ok, { kind: o.money ? 'strong' : 'primary', action: 'confirm-ok', block: true, icon: o.icon, attrs: `data-busy-label="${o.busy || 'Wird gespeichert …'}"` })}${btn('Abbrechen', { kind: 'secondary', action: 'sheet-close', block: true, fk: 'btn:confirm-cancel' })}</div>`;
    openSheet(trigger, 'confirm');
    SH.onOk = onOk;
    if (focusField) setTimeout(() => L.querySelector(`[data-cf="${focusField}"]`)?.focus({ preventScroll: true }), 30);
  }

  /* =================== Kontextmenü (Gedrückt halten, Rechtsklick, Shift+F10) =================== */
  /* Zweiter Weg zu jeder Zeilen-Aktion. Höchstens drei Gruppen, destruktiv unten und rot,
     Vorschau der Zeile mit gleichem Eckradius. Nichts davon gibt es nur hier: alles steht auch im Detail. */
  /* Menüs je Zeilenart (data-menu="art:id"): aus den App-Dateien (menus) */
  const MENUS = {};
  const MN = { row: null, timer: 0, fired: false, items: [] };
  function openMenu(rowEl) {
    if (S.menuOpen || S.sheetOpen || S.busy) return;
    const [k, id] = rowEl.dataset.menu.split(':');
    const def = MENUS[k] && MENUS[k](id); if (!def) return;
    const L = appEl.querySelector('.cs-menu-layer'); if (!L) return;
    MN.row = rowEl; MN.key = rowEl.getAttribute('data-fk');
    /* Bezug ist die Menü-Ebene: im Prototyp fest am Fenster (Dokument scrollt), im Entwurf die App-Fläche */
    const ar = PROTO ? { left: 0, top: 0, width: innerWidth, height: innerHeight } : appEl.getBoundingClientRect(), rr = rowEl.getBoundingClientRect();
    const pv = L.querySelector('.cs-menu__preview'), menu = L.querySelector('.cs-menu');
    const g = rowEl.closest('.cs-group');
    pv.innerHTML = `<div class="${rowEl.className.replace(/\bis-pressed\b/, '')}">${rowEl.innerHTML}</div>`;
    pv.style.cssText = `left:${rr.left - ar.left}px;top:${rr.top - ar.top}px;width:${rr.width}px;--cs-group-radius:${g ? getComputedStyle(g).borderTopLeftRadius : '12px'}`;
    MN.items = [];
    menu.setAttribute('aria-label', `Aktionen: ${def.label}`);
    menu.innerHTML = def.groups.map(grp => `<div class="cs-menu__group" role="group">${grp.map(it => { MN.items.push(it); const i = MN.items.length - 1; return `<button class="cs-menu__item${it.danger ? ' cs-menu__item--danger' : ''}" type="button" role="menuitem" tabindex="-1" data-mi="${i}"><span>${it.label}</span>${I(it.icon)}</button>`; }).join('')}</div>`).join('');
    L.hidden = false;
    /* Lage: unter der Zeile, sonst darüber; die Vorschau rückt bei Bedarf nach oben */
    const mh = menu.offsetHeight, mw = menu.offsetWidth, H = ar.height, gap = 8, top0 = rr.top - ar.top;
    const minTop = parseFloat(getComputedStyle(appEl).getPropertyValue('--cs-safe-top')) + 8 || 8;
    let pvTop = top0, mTop = top0 + rr.height + gap;
    if (mTop + mh > H - 16) { if (top0 - gap - mh >= minTop) mTop = top0 - gap - mh; else { pvTop = Math.max(minTop, H - 16 - mh - gap - rr.height); mTop = pvTop + rr.height + gap; } }
    pv.style.top = `${pvTop}px`;
    menu.style.top = `${mTop}px`;
    menu.style.left = `${Math.min(Math.max(12, rr.left - ar.left + 12), ar.width - mw - 12)}px`;
    menu.style.transformOrigin = mTop > pvTop ? 'top left' : 'bottom left';
    appEl.querySelector('.cs-shell').inert = true;
    mkInert(true);
    S.menuOpen = true;
    requestAnimationFrame(() => L.classList.add('is-open'));
    menu.querySelector('[role="menuitem"]').focus({ preventScroll: true });
  }
  function closeMenu({ restore = true } = {}) {
    if (!S.menuOpen) return;
    const L = appEl.querySelector('.cs-menu-layer');
    S.menuOpen = false;
    L.classList.remove('is-open');
    appEl.querySelector('.cs-shell').inert = false;
    mkInert(false);
    if (restore && MN.row && appEl.contains(MN.row)) MN.row.focus({ preventScroll: true });
    setTimeout(() => { if (!S.menuOpen) L.hidden = true; }, ms('--cs-motion-duration-spatial') + 60);
  }
  function runMenuItem(i) {
    const it = MN.items[i]; if (!it) return;
    const key = MN.key;
    closeMenu({ restore: true });
    setTimeout(() => it.run(key), 10);
  }
  /* Gedrückt halten (Touch und Maus) */
  appEl.addEventListener('pointerdown', e => {
    const r = e.target.closest('[data-menu]');
    if (!r || r.closest('[inert]') || e.button > 0 || S.busy) return;
    MN.fired = false;
    const sx = e.clientX, sy = e.clientY;
    clearTimeout(MN.timer);
    MN.timer = setTimeout(() => { MN.fired = true; r.classList.remove('is-pressed'); openMenu(r); }, ms('--cs-motion-duration-longpress') || 450);
    const cancel = () => { clearTimeout(MN.timer); removeEventListener('pointerup', cancel, true); removeEventListener('pointercancel', cancel, true); removeEventListener('pointermove', mv, true); };
    const mv = ev => { if (Math.abs(ev.clientX - sx) > 8 || Math.abs(ev.clientY - sy) > 8) cancel(); };
    addEventListener('pointerup', cancel, true); addEventListener('pointercancel', cancel, true); addEventListener('pointermove', mv, true);
  });
  /* Nach dem Gedrückt-Halten keinen Klick (Navigation) auslösen */
  appEl.addEventListener('click', e => { if (MN.fired && e.target.closest('[data-menu]')) { MN.fired = false; e.preventDefault(); e.stopImmediatePropagation(); } }, true);
  appEl.addEventListener('contextmenu', e => {
    const r = e.target.closest('[data-menu]');
    if (r && !r.closest('[inert]')) { e.preventDefault(); clearTimeout(MN.timer); if (!S.menuOpen) openMenu(r); }
    else if (e.target.closest('.cs-menu-layer')) e.preventDefault();
  });
  appEl.addEventListener('click', e => {
    const mi = e.target.closest('.cs-menu__item');
    if (mi) { e.stopPropagation(); return runMenuItem(Number(mi.dataset.mi)); }
    if (e.target.closest('.cs-menu__scrim, .cs-menu__preview')) { e.stopPropagation(); closeMenu(); }
  }, true);

  /* =================== Wischen auf Zeilen (Aufgaben) =================== */
  /* Wisch-Aktionen je Zeilenart: aus den App-Dateien (swipes) */
  const SWIPES = {};
  const SW = { fired: false, open: null };
  const REVEAL = 168;
  function closeSwipe(li = SW.open) { if (!li) return; li.classList.remove('is-open'); li.style.removeProperty('--sx'); if (SW.open === li) SW.open = null; }
  appEl.addEventListener('pointerdown', e => {
    if (SW.open && !SW.open.contains(e.target)) closeSwipe();
    const r = e.target.closest('.cs-li--swipe > .cs-row');
    if (!r || S.busy || S.sheetOpen || S.menuOpen || e.button > 0) return;
    const li = r.parentElement, W = li.clientWidth, sx = e.clientX, sy = e.clientY;
    const base = li.classList.contains('is-open') ? -REVEAL : 0;
    let active = false, x = base;
    const mv = ev => {
      const dx = ev.clientX - sx, dy = ev.clientY - sy;
      if (!active) {
        if (Math.abs(dx) > 10 && Math.abs(dx) > Math.abs(dy) * 1.2) { active = true; clearTimeout(MN.timer); li.classList.add('is-swiping'); r.setPointerCapture?.(ev.pointerId); }
        else if (Math.abs(dy) > 10) return end();
        else return;
      }
      x = Math.max(-W * 0.9, Math.min(W * 0.45, base + dx));
      li.style.setProperty('--sx', `${x}px`);
      li.classList.toggle('is-armed-delete', x < -W * 0.6);
      li.classList.toggle('is-armed-done', x > 72);
    };
    const end = () => {
      r.removeEventListener('pointermove', mv); r.removeEventListener('pointerup', end); r.removeEventListener('pointercancel', end);
      if (!active) return;
      SW.fired = true; setTimeout(() => { SW.fired = false; }, 400);
      li.classList.remove('is-swiping', 'is-armed-delete', 'is-armed-done');
      const id = r.dataset.id;
      /* Was Wischen bewirkt, meldet die App unter swipes[art] (Art = Präfix von data-menu) */
      const sw = SWIPES[(r.dataset.menu || '').split(':')[0]];
      if (x < -W * 0.6 && sw) { li.style.setProperty('--sx', `${-W}px`); sw.remove(id); SW.open = null; }
      else if (x < -REVEAL / 2) { li.classList.add('is-open'); li.style.setProperty('--sx', `${-REVEAL}px`); SW.open = li; }
      else { closeSwipe(li); if (x > 72 && sw) sw.done(id); }
    };
    r.addEventListener('pointermove', mv); r.addEventListener('pointerup', end); r.addEventListener('pointercancel', end);
  });
  appEl.addEventListener('click', e => { if (SW.fired && e.target.closest('.cs-li--swipe')) { e.preventDefault(); e.stopImmediatePropagation(); } }, true);

  /* =================== Rand-Wischen zurück =================== */
  /* Nur im Mock-Rahmen. Als installierte Web-App gehört die Randgeste dem System (popstate mit hasUAVisualTransition). */
  const STANDALONE = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  appEl.addEventListener('pointerdown', e => {
    if (STANDALONE || PROTO || S.busy || S.sheetOpen || S.view === 'kit' || !stack().length || isWide() || e.button > 0) return;
    const vp = viewport(); if (!vp || !vp.contains(e.target)) return;
    const r = vp.getBoundingClientRect();
    if (e.clientX - r.left > 20) return;
    const ps = pages(); const top = ps.at(-1), below = ps.at(-2);
    if (!top || !below) return;
    const sx = e.clientX, sy = e.clientY, W = r.width, samples = [];
    let active = false, x = 0;
    const mv = ev => {
      const dx = ev.clientX - sx, dy = ev.clientY - sy;
      if (!active) {
        if (Math.abs(dx) > 8 && Math.abs(dx) > Math.abs(dy)) { active = true; top.classList.add('is-dragging'); below.classList.add('is-dragging'); vp.setPointerCapture?.(ev.pointerId); }
        else if (Math.abs(dy) > 10) return done(false);
        else return;
      }
      x = Math.max(0, dx);
      const p = x / W;
      top.style.transform = `translateX(${x}px)`;
      below.style.transform = `translateX(${-30 * (1 - p)}%)`;
      below.style.setProperty('--cs-shade', String(0.5 * (1 - p)));
      const t = performance.now(); samples.push({ t, x });
      while (samples.length > 2 && t - samples[0].t > 80) samples.shift();
    };
    const done = (finish = true) => {
      vp.removeEventListener('pointermove', mv); vp.removeEventListener('pointerup', up); vp.removeEventListener('pointercancel', cancel);
      if (!active) return;
      let v = 0;
      if (samples.length > 1) { const a = samples[0], b = samples.at(-1); v = (b.x - a.x) / Math.max(1, b.t - a.t); }
      top.classList.remove('is-dragging'); below.classList.remove('is-dragging');
      top.style.transform = ''; below.style.transform = '';
      if (finish && (x / W > 0.5 || v > 0.5)) back({ gesture: true });
      else below.style.removeProperty('--cs-shade');
    };
    const up = () => done(true), cancel = () => done(false);
    vp.addEventListener('pointermove', mv); vp.addEventListener('pointerup', up); vp.addEventListener('pointercancel', cancel);
  });

  /* =================== Druck-Feedback =================== */
  const PRESS = '.cs-row:is(a,button), .cs-btn, .cs-tab, .cs-chip, .cs-tile, .cs-card, .cs-icon-button, .cs-back, .cs-kv__btn, .cs-preview, .cs-section__link, .cs-capsule, .cs-suggest__src, .cs-search__cancel';
  appEl.addEventListener('pointerdown', e => {
    const el = e.target.closest(PRESS);
    if (!el || el.closest('[inert]')) return;
    const sx = e.clientX, sy = e.clientY;
    /* Berührungspunkt für Themes mit Licht am Finger (D), einmal beim Aufsetzen */
    const rr = el.getBoundingClientRect();
    if (rr.width) { el.style.setProperty('--cs-press-x', `${Math.round((sx - rr.left) / rr.width * 100)}%`); el.style.setProperty('--cs-press-y', `${Math.round((sy - rr.top) / rr.height * 100)}%`); }
    const t = setTimeout(() => el.classList.add('is-pressed'), ms('--cs-motion-duration-press') || 60);
    const off = () => { clearTimeout(t); el.classList.remove('is-pressed'); removeEventListener('pointerup', off, true); removeEventListener('pointercancel', off, true); removeEventListener('pointermove', mv, true); };
    const mv = ev => { if (Math.abs(ev.clientX - sx) > 8 || Math.abs(ev.clientY - sy) > 8) off(); };
    addEventListener('pointerup', off, true); addEventListener('pointercancel', off, true); addEventListener('pointermove', mv, true);
  });

  /* =================== Klicks =================== */
  appEl.addEventListener('click', e => {
    const a = e.target.closest('a[href^="#"]');
    if (a && appEl.contains(a)) {
      e.preventDefault();
      if (a.closest('[inert]')) return;
      if (a.dataset.tab) { if (S.sheetOpen) closeSheet(); return selectTab(a.dataset.tab); }
      if (a.dataset.push) return go(a.dataset.push, a.getAttribute('data-fk'));
      return;
    }
    const pb = e.target.closest('[data-push-btn]');
    if (pb) return go(pb.dataset.pushBtn, pb.getAttribute('data-fk'));
    const b = e.target.closest('[data-action]');
    if (!b || b.closest('[inert]')) return;
    const fn = ACTIONS[b.dataset.action];
    if (fn) fn(b, b.dataset.id, e);
  });
  appEl.addEventListener('input', e => {
    const inp = e.target.closest('[data-search]');
    if (!inp) return;
    const sec = inp.closest('.cs-page');
    const key = S.tab;
    filt(key).q = inp.value;
    sec.querySelector('.cs-search__clear').hidden = !inp.value;
    rerenderResults(sec);
  });
  /* Suchmodus: Fokus ins Feld zeigt „Abbrechen“ (und in Paper „Zuletzt gesucht“) */
  appEl.addEventListener('focusin', e => {
    const inp = e.target.closest?.('[data-search]');
    if (!inp || S.view === 'kit') return;
    const sec = inp.closest('.cs-page');
    if (!filt(S.tab).searching) setSearching(sec, true);
  });
  appEl.addEventListener('keydown', e => {
    const inp = e.target.closest?.('[data-search]');
    if (!inp || S.view === 'kit') return;
    if (e.key === 'Enter') { e.preventDefault(); remember(inp.value); inp.blur(); }
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); setSearching(inp.closest('.cs-page'), false, { clear: true }); }
  });
  function rerenderResults(sec, { keepPinned } = {}) {
    const r = sec.querySelector('[data-results]'); if (!r) return;
    const sc = sec.querySelector('[data-scroll]'), st = sec.querySelector('.cs-sticky');
    /* natürliche Lage der Leiste (offsetTop meldet bei sticky die angeheftete Lage) */
    const prev = st && st.previousElementSibling;
    const pinTop = st ? (prev ? prev.offsetTop + prev.offsetHeight : 0) - parseFloat(getComputedStyle(st).top || 0) : 0;
    const pinned = st && scY(sec) >= pinTop - 1;
    const m = rootModel(S.app, S.tab);
    models.set(sec, m);
    r.innerHTML = m.results();
    const chipsEl = st && st.querySelector('.cs-chips');
    if (chipsEl && m.sticky) {
      const tmp = document.createElement('div'); tmp.innerHTML = m.sticky;
      const nc = tmp.querySelector('.cs-chips');
      if (nc) { const left = chipsEl.scrollLeft; chipsEl.innerHTML = nc.innerHTML; chipsEl.scrollLeft = left; }
    }
    sizeResults(sec);
    if (keepPinned && pinned) setScY(sec, pinTop);
    sec._update && sec._update();
  }

  const ACTIONS = {
    back: () => back(),
    more: b => openSheet(b),
    'sheet-close': () => closeSheet(),
    'proto-app': (b, id) => { if (id === S.app) return; S.app = id; S.tab = 'home'; S.navDepth = 0; window.scrollTo(0, 0); history.replaceState(null, '', hashOf()); render(); appEl.querySelector('h1')?.focus({ preventScroll: true }); },
    'proto-dir': (b, id) => { if (id !== S.theme) location.href = `../${id}/index.html${keepSearch()}${location.hash}`; },
    'proto-farbe': (b, id) => setFarbe(id),
    'proto-glas': (b, id) => setGlas(id),
    'proto-brand': (b, id) => { const q = new URLSearchParams(location.search); q.delete('open'); id === 'niiku' ? q.set('brand', 'niiku') : q.delete('brand'); const t = q.toString(); location.href = `${location.pathname}${t ? `?${t}` : ''}${location.hash}`; },
    'proto-fullscreen': () => { if (document.fullscreenElement) document.exitFullscreen?.(); else document.documentElement.requestFullscreen?.().catch(() => {}); },
    'sheet-profile': () => { closeSheet(); setTimeout(() => go('profil', 'btn:profil'), 10); },
    tile: (b, id) => { closeSheet(); toast(`${id}: im Entwurf nicht ausgebaut`, { icon: 'info' }); },
    toast: (b, id) => toast(id, { icon: /nicht ausgebaut/.test(id) ? 'info' : 'checkCircle' }),
    chip: (b, id) => {
      const st = filt(S.tab); if (st.chip === id && id !== 'all') st.chip = 'all'; else st.chip = id;
      const sec = b.closest('.cs-page');
      rerenderResults(sec, { keepPinned: true });
      sec.querySelector(`[data-fk="chip:${CSS.escape(id)}"]`)?.focus({ preventScroll: true });
    },
    'reset-filter': b => { const st = filt(S.tab); st.chip = 'all'; st.q = ''; const sec = b.closest('.cs-page'); const inp = sec.querySelector('[data-search]'); if (inp) { inp.value = ''; sec.querySelector('.cs-search__clear').hidden = true; } rerenderResults(sec); sec.querySelector('[data-fk="chip:all"]')?.focus({ preventScroll: true }); },
    clear: b => { const sec = b.closest('.cs-page'); const inp = sec.querySelector('[data-search]'); inp.value = ''; filt(S.tab).q = ''; b.hidden = true; rerenderResults(sec); inp.focus(); },
    seg: (b, id) => {
      const sec = b.closest('.cs-page');
      if (sec.closest('.cs-app') && S.view === 'kit') { const g = b.closest('.cs-segment'); g.querySelectorAll('button').forEach((x, i) => { x.setAttribute('aria-pressed', String(x === b)); if (x === b) g.style.setProperty('--i', i); }); return; }
      filt(S.tab).seg = id;
      refreshPage(sec);
      sec.querySelector(`[data-fk="seg:${id}"]`)?.focus({ preventScroll: true });
    },
    'busy-toast': (b, id) => { setBusy(b, true); setTimeout(() => { setBusy(b, false); toast(id); }, 700); },
    'recent-pick': (b, id) => {
      const sec = b.closest('.cs-page'); const st = filt(S.tab); const inp = sec.querySelector('[data-search]');
      st.q = id; inp.value = id; sec.querySelector('.cs-search__clear').hidden = false;
      remember(id); rerenderResults(sec);
    },
    'recent-clear': b => { S.recent[S.app] = []; const sec = b.closest('.cs-page'); rerenderResults(sec); sec.querySelector('[data-search]')?.focus({ preventScroll: true }); live('Zuletzt gesucht gelöscht'); },
    'search-cancel': b => { const sec = b.closest('.cs-page'); setSearching(sec, false, { clear: true }); },
    'reset-chip': b => { const st = filt(S.tab); st.chip = 'all'; const sec = b.closest('.cs-page'); rerenderResults(sec); sec.querySelector('[data-fk="chip:all"]')?.focus({ preventScroll: true }); },
    'sg-ok': (b, id) => {
      const o = suggestList(S.app).find(x => x.id === id); if (!o) return;
      if (o.consequential) return confirmSheet(o.sheet(), b, () => applySuggestion(o));
      applySuggestion(o, b);
    },
    'sg-edit': (b, id) => {
      const o = suggestList(S.app).find(x => x.id === id); if (!o) return;
      if (o.edit) return o.edit();
      const sh = o.sheet(); confirmSheet(sh, b, () => applySuggestion(o), sh.fields?.[0]?.id);
    },
    'sg-no': (b, id) => {
      const o = suggestList(S.app).find(x => x.id === id); if (!o) return;
      collapseSuggestion(id, () => S.dismissed.add(id));
      toast('Vorschlag verworfen', { action: 'Widerrufen', onAction: () => { S.dismissed.delete(id); refreshTop(); topPage()?.querySelector(`[data-fk="btn:sg-ok:${CSS.escape(id)}"]`)?.focus({ preventScroll: true }); } });
    },
    'sg-all': () => {
      const easy = suggestList(S.app).filter(o => !o.consequential);
      easy.forEach(o => o.apply());
      refreshTop(); updateTabbar();
      appEl.querySelector('.cs-page.is-top h1')?.focus({ preventScroll: true });
      toast(`${easy.length} Vorschläge übernommen`, { action: 'Widerrufen', onAction: () => { easy.forEach(o => o.undo()); refreshTop(); updateTabbar(); } });
    },
    'confirm-ok': b => {
      const f = SH.onOk; if (!f) return;
      setBusy(b, true);
      setTimeout(() => { closeSheet({ restore: false }); f(); }, 700);
    },
    ...KitActions(),
  };
  /* Wartezustand: Spinner im Knopf und neues Label („Wird gespeichert …“), Breite bleibt */
  function setBusy(b, on) {
    const lab = b.querySelector('span');
    if (on) {
      b.setAttribute('aria-busy', 'true');
      b.style.minWidth = `${b.offsetWidth}px`;
      const i = b.querySelector('svg'); const sp = I('loader', 'cs-i cs-spin'); if (i) { b._icon = i.outerHTML; i.outerHTML = sp; } else b.insertAdjacentHTML('afterbegin', sp);
      if (lab) { b._label = lab.textContent; lab.textContent = b.dataset.busyLabel || `Wird gespeichert${NB}…`; }
    } else {
      b.removeAttribute('aria-busy'); b.style.minWidth = '';
      const sp = b.querySelector('.cs-spin'); if (sp) { if (b._icon) sp.outerHTML = b._icon; else sp.remove(); }
      if (lab && b._label) lab.textContent = b._label;
    }
  }
  const live = msg => { const l = appEl.querySelector('#cs-live'); if (l) { l.textContent = ''; setTimeout(() => { l.textContent = msg; }, 30); } };
  function refreshTop() { const t = topPage(); if (t) refreshPage(t); }
  /* Zeile sichtbar zuklappen; danach gilt der Zustand. Widerrufen klappt sie wieder auf. */
  function collapseLi(li, after) {
    if (!li) { after(); return; }
    /* Fokus nicht auf einer verschwindenden Zeile lassen */
    if (li.contains(document.activeElement)) {
      let n = li.nextElementSibling; while (n && n.hidden) n = n.nextElementSibling;
      let pr = li.previousElementSibling; while (pr && pr.hidden) pr = pr.previousElementSibling;
      const t = (n || pr)?.querySelector('a[href], button') || topPage()?.querySelector('h1');
      t?.focus({ preventScroll: true });
    }
    li.classList.add('is-collapsing');
    setTimeout(() => { after(); li.hidden = true; }, ms('--cs-motion-duration-collapse') + 20);
  }
  function removeRow(key, apply, undo, msg) {
    const li = key ? topPage()?.querySelector(`[data-fk="${CSS.escape(key)}"]`)?.closest('li') : null;
    /* Nach dem Zuklappen alles neu zählen (Kopf, Abschnitte, Filter-Chips), Fokus bleibt auf derselben Zeile */
    collapseLi(li, () => { apply(); refreshKeepFocus(); updateTabbar(); });
    toast(msg, { action: 'Widerrufen', onAction: () => { undo(); refreshTop(); updateTabbar(); topPage()?.querySelector(`[data-fk="${CSS.escape(key || '')}"]`)?.focus({ preventScroll: true }); } });
  }
  function refreshKeepFocus() {
    const fk = document.activeElement?.getAttribute?.('data-fk');
    refreshTop();
    const t = topPage();
    (fk && t?.querySelector(`[data-fk="${CSS.escape(fk)}"]`) || (t?.contains(document.activeElement) ? null : t?.querySelector('h1')))?.focus({ preventScroll: true });
  }
  /* Aus dem Detail heraus: erst zurück, dann klappt die Zeile in der Liste sichtbar zu */
  function removeFromDetail(apply, undo, msg) {
    const key = stack().at(-1)?.fk;
    back();
    setTimeout(() => {
      const li = key ? topPage()?.querySelector(`[data-fk="${CSS.escape(key)}"]`)?.closest('li') : null;
      collapseLi(li, () => { apply(); updateTabbar(); });
    }, ms('--cs-motion-duration-push') + 40);
    toast(msg, { action: 'Widerrufen', onAction: () => { undo(); refreshTop(); updateTabbar(); topPage()?.querySelector(`[data-fk="${CSS.escape(key || '')}"]`)?.focus({ preventScroll: true }); } });
  }
  /* FLIP: Elemente gleiten von der alten an die neue Stelle; was geht, blendet vorher aus */
  function flip(sec, mutate, leaving) {
    if (!sec) { mutate(); return; }
    const key = x => `${x.closest('ul')?.className || ''}|${x.dataset.fk || x.dataset.push}`;
    const els = () => [...sec.querySelectorAll('li > [data-fk]')];
    const before = new Map(els().map(x => [key(x), x.getBoundingClientRect()]));
    const run = () => {
      mutate();
      if (RM.matches) return;
      const easing = getComputedStyle(appEl).getPropertyValue('--cs-motion-easing-spatial').trim() || 'ease-out';
      els().forEach(x => {
        const b = before.get(key(x)); if (!b) return;
        const a = x.getBoundingClientRect(), dx = b.left - a.left, dy = b.top - a.top;
        if (Math.abs(dx) < 1 && Math.abs(dy) < 1) return;
        x.parentElement.animate([{ transform: `translate(${dx}px, ${dy}px)` }, { transform: 'none' }], { duration: ms('--cs-motion-duration-spatial-slow'), easing });
      });
    };
    const out = [].concat(leaving || []).filter(Boolean);
    if (!out.length || RM.matches) { if (RM.matches) out.forEach(li => li.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 120 })); return out.length && RM.matches ? setTimeout(run, 120) : run(); }
    out.forEach(li => li.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'scale(.94)' }], { duration: 160, easing: 'ease-in', fill: 'forwards' }));
    setTimeout(run, 160);
  }
  function collapseSuggestion(id, after) {
    const li = topPage()?.querySelector(`li[data-id="sg:${CSS.escape(id)}"]`);
    const next = li && (li.nextElementSibling || li.previousElementSibling);
    collapseLi(li, () => {
      after(); refreshTop(); updateTabbar();
      const nid = next?.getAttribute('data-id');
      const t = (nid && topPage()?.querySelector(`li[data-id="${CSS.escape(nid)}"] .cs-btn--primary`)) || topPage()?.querySelector('h1');
      t?.focus({ preventScroll: true });
    });
  }
  function applySuggestion(o) {
    collapseSuggestion(o.id, () => o.apply());
    toast(o.done, { action: 'Widerrufen', onAction: () => { o.undo(); refreshTop(); updateTabbar(); topPage()?.querySelector(`[data-fk="btn:sg-ok:${CSS.escape(o.id)}"]`)?.focus({ preventScroll: true }); } });
  }
  function remember(t) {
    t = t.trim(); if (!t || !S.recent[S.app]) return;
    S.recent[S.app] = [t, ...S.recent[S.app].filter(x => x.toLowerCase() !== t.toLowerCase())].slice(0, 5);
  }
  function setSearching(sec, on, { clear } = {}) {
    const st = filt(S.tab);
    const inp = sec.querySelector('[data-search]');
    st.searching = on;
    if (clear) { st.q = ''; if (inp) inp.value = ''; const c = sec.querySelector('.cs-search__clear'); if (c) c.hidden = true; }
    sec.querySelector('.cs-search')?.classList.toggle('is-active', on);
    const cb = sec.querySelector('.cs-search__cancel'); if (cb) cb.hidden = !on;
    rerenderResults(sec);
    if (!on) inp?.blur();
  }

  /* =================== Tastatur =================== */
  document.addEventListener('keydown', e => {
    if (S.menuOpen) {
      const items = [...appEl.querySelectorAll('.cs-menu__item')];
      const i = items.indexOf(document.activeElement);
      if (e.key === 'Escape') { e.preventDefault(); return closeMenu(); }
      if (e.key === 'ArrowDown' || (e.key === 'Tab' && !e.shiftKey)) { e.preventDefault(); items[(i + 1) % items.length].focus(); }
      else if (e.key === 'ArrowUp' || (e.key === 'Tab' && e.shiftKey)) { e.preventDefault(); items[(i - 1 + items.length) % items.length].focus(); }
      else if (e.key === 'Home') { e.preventDefault(); items[0].focus(); }
      else if (e.key === 'End') { e.preventDefault(); items.at(-1).focus(); }
      return;
    }
    if ((e.key === 'ContextMenu' || (e.shiftKey && e.key === 'F10')) && document.activeElement?.matches?.('[data-menu]')) { e.preventDefault(); return openMenu(document.activeElement); }
    if (S.sheetOpen) {
      if (e.key === 'Escape') { e.preventDefault(); return closeSheet(); }
      if (e.key === 'Tab') {
        const sh = sheetEl();
        const f = [...sh.querySelectorAll('button, a[href], input, textarea, [tabindex="0"]')].filter(x => !x.hidden && x.offsetParent !== null);
        if (!f.length) return;
        const first = f[0], last = f.at(-1);
        if (e.shiftKey && (document.activeElement === first || document.activeElement === sh)) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
        else if (!sh.contains(document.activeElement)) { e.preventDefault(); first.focus(); }
      }
      return;
    }
    if ((e.metaKey || e.ctrlKey) && !e.shiftKey && e.key.toLowerCase() === 'z' && T.undo && !e.target.closest?.('input, textarea')) { e.preventDefault(); runUndo(); }
    if (e.key === 'Escape' && stack().length && appEl.contains(document.activeElement) && !e.target.closest('input, textarea')) { e.preventDefault(); back(); }
  });
  appEl.addEventListener('click', e => { if (e.target.closest('#cs-toast .cs-toast__action')) { e.stopPropagation(); runUndo(); } }, true);

  /* =================== Bausteine =================== */
  function kitModel() {
    const a = appObj();
    const cs = getComputedStyle(appEl);
    const tok = n => cs.getPropertyValue(n).trim();
    const C = CsColor;
    const surface = tok('--cs-neutral-surface'), page = tok('--cs-neutral-page');
    const steps = Array.from({ length: 12 }, (_, i) => tok(`--cs-accent-${i + 1}`));
    const fg = h => C.contrast('#ffffff', h) >= 4.5 ? '#ffffff' : tok('--cs-neutral-text-1');
    const ratio = (x, y) => `${C.contrast(x, y).toFixed(1)}:1`;
    /* Rolle links, rechts ein festes Raster: Farbpunkt, Hex-Wert, darunter das Verhältnis in Grau (bricht nie gestaucht) */
    const roleLine = (name, val, note) => `<div class="cs-tokline cs-tokline--role"><code>${name}</code><b><i style="background:${val}" aria-hidden="true"></i><span>${val}</span><small>${note}</small></b></div>`;
    const accentAll = APPS.map(x => ({ x, r: C.roles(x.seed, { surface, page }) }));
    const dataNames = ['Blau', 'Grün', 'Orange', 'Rosé', 'Violett', 'Petrol', 'Ocker', 'Schiefer'];
    const near = tok('--cs-accent-near-negative') === '1';
    const kitSec = (id, title, body) => `<section class="cs-kit__sec" aria-labelledby="kit-${id}"><h2 class="cs-kit__h" id="kit-${id}">${title}</h2>${body}</section>`;
    const left = [
      kitSec('acc', `Akzent · ${a.name}`, `<div class="cs-pane"><ol class="cs-swatches" role="list" aria-label="Akzentskala 1 bis 12">${steps.map((h, i) => `<li class="cs-swatch${i === 8 || i === 10 ? ' is-role' : ''}" style="background:${h};color:${fg(h)}"><span>${i + 1}</span>${sr(` ${h}${i === 8 ? ', Fläche' : i === 10 ? ', Text' : ''}`)}</li>`).join('')}</ol>
        <div style="margin-top:12px">${roleLine('bg-accent', tok('--cs-color-bg-accent'), `Schrift ${ratio(tok('--cs-color-text-on-accent'), tok('--cs-color-bg-accent'))}`)}${roleLine('text-accent', tok('--cs-color-text-accent'), `${ratio(tok('--cs-color-text-accent'), surface)} auf Fläche`)}${roleLine('indicator-accent', tok('--cs-color-indicator-accent'), `${ratio(tok('--cs-color-indicator-accent'), page)} Grafik`)}${roleLine('focus-ring', tok('--cs-color-focus-ring'), `${ratio(tok('--cs-color-focus-ring'), page)} Ring`)}</div>
        ${near ? `<p class="cs-note">${I('alert')}<span>Der Akzent liegt nah am Negativ-Rot. Destruktive Aktionen erscheinen deshalb nur als Quiet-Text, Beträge nie in Akzentfarbe.</span></p>` : ''}
        <p class="cs-note">${I('info')}<span>Erzeugt mit <code>node color.js build</code> aus ${a.seed}. Text mindestens 5.0:1, Grafik 3:1.</span></p></div>`),
      kitSec('all', 'Alle fünf Akzente', `<div class="cs-pane"><ul class="cs-accentrow" role="list">${accentAll.map(({ x, r }) => `<li><span class="cs-accentrow__solid" style="background:${r.bgAccent};color:${r.textOnAccent}">${x.name}</span><span class="cs-accentrow__text" style="color:${r.textAccent}">${r.checks.text.toFixed(1)}:1</span></li>`).join('')}</ul></div>`),
      kitSec('data', 'Datenfarben', `<div class="cs-pane"><ul class="cs-legend cs-legend--kit" role="list">${dataNames.map((n, i) => { const v = tok(`--cs-color-data-${i + 1}`); return `<li style="--c:${v}"><i aria-hidden="true"></i><span class="cs-legend__name">${i + 1} ${n}</span><span class="cs-legend__value">${ratio(v, surface)}</span></li>`; }).join('')}</ul></div>`),
      kitSec('type', 'Schrift', `<div class="cs-pane cs-typeramp">${[['large-title', 'Großer Titel', 'cs-ty-lt'], ['title-2', 'Seitentitel', 'cs-ty-t2'], ['title-3', 'Hero-Titel', 'cs-ty-t3'], ['headline', 'Zeilentitel', 'cs-ty-hl'], ['body', 'Fließtext für Beschreibungen', 'cs-ty-body'], ['subhead', 'Untertitel, Sektionskopf', 'cs-ty-sub'], ['tab', 'Tab-Label (Ausnahme 12)', 'cs-ty-tab']].map(([t, s, c]) => `<div class="cs-tokline"><span class="${c}">${s}</span><code>${t}</code></div>`).join('')}<div class="cs-tokline"><span class="cs-ty-body cs-num">Kontostand 31’806.05 · −84.20</span><code>tnum</code></div><div class="cs-tokline"><span class="cs-ty-body cs-ty-label">Zeile <span class="cs-ty-em">betont</span></span><code>500 → 600</code></div><div class="cs-tokline"><span class="cs-ty-body cs-ty-regular">Fließtext <span class="cs-ty-em-body">betont</span></span><code>400 → 500</code></div></div>
        <p class="cs-note">${I('info')}<span>Betont heißt dieselbe Größe, eine Gewichtsstufe mehr: ungelesene Zeilen, aktiver Tab, gewählter Chip. Alle Größen in rem, Höhen nur als min-height.</span></p>`),
      kitSec('a11y', 'Textgröße und Kontrast', `${group([
        row({ key: 'k:text', action: 'kit-text', attrs: `role="switch" aria-checked="${S.textPlus}"`, lead: ichip('textSize', 8), title: 'Textgröße +2', sub: '<span>Wurzel 19 statt 16 px, wie Dynamic Type „Extragroß“</span>', trail: '<span class="cs-switch" aria-hidden="true"><span></span></span>', cls: 'cs-row--double cs-row--switch' }),
        row({ key: 'k:contrast', action: 'kit-contrast', attrs: `role="switch" aria-checked="${S.contrast}"`, lead: ichip('contrast', 8), title: 'Mehr Kontrast', sub: '<span>Wie die Systemeinstellung: Sekundärtext dunkler, Linien kräftiger</span>', trail: '<span class="cs-switch" aria-hidden="true"><span></span></span>', cls: 'cs-row--double cs-row--switch' }),
      ])}<p class="cs-note">${I('info')}<span>Beide Schalter gelten auch in der App. Mehr Kontrast greift sonst über prefers-contrast: more.</span></p>`),
      kitSec('icon', 'App-Icon', `<div class="cs-pane"><div class="cs-appicons"><span class="cs-appicon cs-appicon--xl" style="--ic-bg:${tok('--cs-color-bg-accent')};--ic-fg:${tok('--cs-color-text-on-accent')}" role="img" aria-label="App-Icon ${a.name}"><svg viewBox="0 0 24 24" aria-hidden="true">${a.glyph}</svg></span>
          <ul class="cs-appicons__row" role="list">${accentAll.map(({ x, r }) => `<li><span class="cs-appicon" style="--ic-bg:${r.bgAccent};--ic-fg:${r.textOnAccent}" aria-hidden="true"><svg viewBox="0 0 24 24">${x.glyph}</svg></span><span>${x.name}</span></li>`).join('')}</ul></div>
        <p class="cs-note">${I('info')}<span>1024 × 1024 ohne Maske, Akzentfläche, gefülltes Logo mittig (56 %), kein Text, kein Glanz, kein Verlauf. Die Ecken rundet das System.</span></p></div>`),
      kitSec('motion', 'Bewegung', `<div class="cs-pane"><div class="cs-tokline"><span>Lage, Größe, Form</span><code>spatial k 700 · ζ 0.9 · 220 ms</code></div><div class="cs-tokline"><span>Farbe, Deckkraft</span><code>effects k 1600 · ζ 1 · 210 ms</code></div><div class="cs-tokline"><span>Push und Sheet</span><code>cubic-bezier(.32,.72,0,1)</code></div>
        <div class="cs-motiondemo" aria-hidden="true"><span class="cs-motiondemo__track"><i class="cs-motiondemo__dot"></i></span><span class="cs-motiondemo__fade"></span></div>
        <div class="cs-actions--row">${btn('Abspielen', { kind: 'secondary', action: 'kit-motion', compact: true, icon: 'refresh' })}</div>
        <p class="cs-note">${I('info')}<span>Drücken: Ecke 12 → 10 und scale(.97) mit effects-fast (140 ms). Weniger Bewegung: nur Überblendungen.</span></p></div>`),
    ];
    const right = [
      kitSec('btn', 'Knöpfe', `<div class="cs-pane"><div class="cs-actions">${btn('Speichern', { kind: 'primary', block: true, action: 'kit-noop' })}${btn('Als bezahlt markieren', { kind: 'ink', block: true, action: 'kit-noop' })}${btn('Abbrechen', { kind: 'secondary', block: true, action: 'kit-noop' })}<button class="cs-btn cs-btn--primary cs-btn--block" type="button" aria-busy="true" data-fk="btn:busydemo">${I('loader', 'cs-i cs-spin')}<span>Wird gespeichert${NB}…</span></button></div>
        <div class="cs-actions--row" style="margin-top:8px">${btn('Mehr erfahren', { kind: 'quiet', action: 'kit-noop', compact: true })}${btn('Löschen', { kind: 'danger-quiet', action: 'kit-noop' })}${btn('Busy zeigen', { kind: 'secondary', action: 'kit-busy', compact: true })}</div></div>`),
      kitSec('field', 'Eingabe', `<div class="cs-pane"><div class="cs-field"><label for="kit-amount">Betrag</label><input id="kit-amount" inputmode="decimal" value="84.20" aria-describedby="kit-amount-help"><p class="cs-field__help" id="kit-amount-help">Punkt als Dezimaltrenner</p></div>
        <div class="cs-field"><label for="kit-iban">IBAN</label><input id="kit-iban" value="DE12 3456" aria-invalid="true" aria-describedby="kit-iban-err" autocomplete="off" data-kit-iban><p class="cs-field__error" id="kit-iban-err">${I('alert')}<span>Die IBAN ist zu kurz: 22 Zeichen nötig.</span></p></div></div>`),
      kitSec('nav', 'Suche, Segment, Chips', `<div class="cs-pane">${search('Beispiel durchsuchen', '')}<div style="margin-top:8px">${segment([{ id: 'w', label: 'Woche' }, { id: 'm', label: 'Monat' }, { id: 'j', label: 'Jahr' }], 'm', 'Zeitraum')}</div><div style="margin-top:8px">${chips([{ id: 'k1', label: 'Alle', count: 15 }, { id: 'k2', label: 'Neu', count: 2 }, { id: 'k3', label: 'Lebensmittel', count: 4 }], 'k1').replace(/data-action="chip"/g, 'data-action="kit-chip"')}</div></div>`),
      kitSec('stats', 'Kennzahlen', stats([{ label: 'Kontostand', value: `31’806${EUR}` }, { label: 'Ausgaben Dez.', value: `1’457${EUR}`, delta: `<span aria-hidden="true">▼${NB}12${NB}%</span>${sr('12 Prozent weniger')}`, deltaTone: 'cs-tone-positive' }, { label: 'Fällig · 696.30', value: '3' }])),
      kitSec('rows', 'Zeilen', group([
        row({ key: 'k:r1', action: 'kit-noop', title: 'Einfache Zeile', trail: chev() }),
        row({ key: 'k:r2', action: 'kit-noop', lead: ichip('cart', 2), title: 'Markthalle Feldmann', dot: true, sub: '<span>Lebensmittel</span>', value: n2(-84.2), cls: 'cs-row--double', trail: chev() }),
        row({ key: 'k:r3', action: 'kit-noop', lead: mark('linden'), title: 'Girokonto', value: n2(4812.4), cls: 'cs-row--double', trail: chev() }),
        row({ key: 'k:r4', action: 'kit-noop', lead: appApi('paper').thumb(D.docs[0]), title: esc(D.docs[0].title), wrap: true, sub: `${I('receipt')}<span>Brandt · 2.${NB}Dez.</span>`, value: n2(-214.3), meta: 'bis 8.' + NB + 'Dez.', metaTone: 'cs-tone-warning', cls: 'cs-row--thumb', trail: chev() }),
        row({ key: 'k:r5', action: 'kit-check', attrs: 'role="checkbox" aria-checked="false"', lead: `<span class="cs-check">${I('check')}</span>`, title: 'Elternabend bestätigen', sub: '<span>Familie</span>', meta: 'heute', metaTone: 'cs-tone-warning', cls: 'cs-row--double cs-row--check' }),
      ])),
      kitSec('load', 'Laden', `<div class="cs-pane cs-kitload"><div class="cs-actions--row">${btn('Erstladen zeigen', { kind: 'secondary', action: 'kit-skeleton', compact: true })}${btn('Aktualisieren zeigen', { kind: 'secondary', action: 'kit-stale', compact: true })}</div>
        <div class="cs-kitload__box"><div class="cs-progress" hidden><i></i></div><div class="cs-kitload__list" aria-live="polite">${kitLoadList()}</div></div>
        <p class="cs-note">${I('info')}<span>Skeleton nur beim ersten Laden und erst nach 300 ms. Beim Aktualisieren bleibt das alte Bild stehen (Deckkraft .58) mit 2-px-Balken.</span></p></div>`),
      kitSec('empty', 'Leerzustand', `<div class="cs-pane">${empty('inbox', 'Noch keine Belege. Fotografiere eine Rechnung oder leite eine Mail weiter.', btn('Beleg scannen', { kind: 'secondary', action: 'kit-noop', icon: 'scan', compact: true }))}</div>`),
      kitSec('toast', 'Toast und Badge', `<div class="cs-pane"><div class="cs-toast cs-toast--static">${I('checkCircle')}<span class="cs-toast__msg">Buchung ausgeblendet</span><button class="cs-toast__action" type="button" data-action="kit-toast" data-fk="btn:kittoast">Widerrufen</button></div>
        <div class="cs-actions--row" style="margin-top:12px">${btn('Toast zeigen', { kind: 'secondary', action: 'kit-toast', compact: true })}${status('Neu', 'accent')}${status('Geprüft', 'positive', 'checkCircle')}${status('Überfällig', 'negative', 'alert')}</div>
        <div class="cs-minitabs" aria-hidden="true"><div class="cs-tabbar">${TABS[S.app].map((t, i) => `<span class="cs-tab"${i === 0 ? ' aria-current="page"' : ''}><span class="cs-tab__icon">${I(t.icon)}${i === 1 ? '<span class="cs-badge">2</span>' : ''}</span><span class="cs-tab__label">${t.label}</span></span>`).join('')}<span class="cs-tab"><span class="cs-tab__icon">${I('ellipsis')}</span><span class="cs-tab__label">Mehr</span></span></div></div></div>`),
    ];
    return { title: 'Bausteine', h1: 'bar', wide: true, html: `<div class="cs-kit cs-kit-grid"><div>${left.join('')}</div><div>${right.join('')}</div></div>` };
  }
  function kitLoadList() {
    return group(D.finance.bookings.slice(0, 3).map(b => { const c = appApi('finance').catOf(b); return row({ key: `kl:${b.id}`, lead: ichip(c.icon, c.data), title: esc(b.who), sub: `<span>${c.name}</span>`, value: n2(b.amount, true), cls: 'cs-row--double' }); }));
  }
  function kitMount(sec) {
    const iban = sec.querySelector('[data-kit-iban]');
    iban?.addEventListener('input', () => {
      const ok = iban.value.replace(/\s/g, '').length >= 22;
      iban.setAttribute('aria-invalid', String(!ok));
      sec.querySelector('#kit-iban-err').hidden = ok;
    });
  }
  function KitActions() {
    return {
      'kit-noop': b => toast(`${b.textContent.trim() || 'Aktion'}: nur Muster`, { icon: 'info' }),
      'kit-busy': b => { const t = b.closest('.cs-pane').querySelector('.cs-btn--primary:not([aria-busy])'); if (!t) return; setBusy(t, true); setTimeout(() => setBusy(t, false), 1500); },
      'kit-chip': b => { b.closest('.cs-chips').querySelectorAll('.cs-chip').forEach(x => x.setAttribute('aria-pressed', String(x === b))); },
      'kit-check': b => b.setAttribute('aria-checked', String(b.getAttribute('aria-checked') !== 'true')),
      'kit-toast': () => toast('Buchung ausgeblendet', { action: 'Widerrufen', onAction: () => toast('Wiederhergestellt') }),
      'kit-text': () => { S.textPlus = !S.textPlus; render(); appEl.querySelector('[data-fk="k:text"]')?.focus({ preventScroll: true }); },
      'kit-contrast': () => { S.contrast = !S.contrast; render(); appEl.querySelector('[data-fk="k:contrast"]')?.focus({ preventScroll: true }); },
      'kit-motion': b => { const d = b.closest('.cs-pane').querySelector('.cs-motiondemo'); d.classList.toggle('is-on'); },
      'kit-skeleton': b => {
        const box = b.closest('.cs-pane').querySelector('.cs-kitload__list');
        box.innerHTML = '';
        box.setAttribute('aria-busy', 'true');
        const t = setTimeout(() => { box.innerHTML = `<div class="cs-group">${[1, 2, 3].map(() => `<div class="cs-skeleton-row"><span class="cs-skel cs-skel--chip"></span><span class="cs-skel-lines"><span class="cs-skel" style="width:62%;height:12px"></span><span class="cs-skel" style="width:38%;height:10px"></span></span><span class="cs-skel" style="width:52px;height:12px"></span></div>`).join('')}</div>`; }, 300);
        setTimeout(() => { clearTimeout(t); box.innerHTML = kitLoadList(); box.removeAttribute('aria-busy'); }, 1600);
      },
      'kit-stale': b => {
        const pane = b.closest('.cs-pane');
        const box = pane.querySelector('.cs-kitload__list'), pr = pane.querySelector('.cs-progress');
        box.classList.add('is-stale'); pr.hidden = false; box.setAttribute('aria-busy', 'true');
        setTimeout(() => { box.classList.remove('is-stale'); pr.hidden = true; box.removeAttribute('aria-busy'); }, 1600);
      },
    };
  }

  /* =================== Entwurfs-Leiste =================== */
  const mk = document.getElementById('mk') || document.createElement('div');
  function renderMock() {
    const t = themeObj(), a = appObj();
    const cs = getComputedStyle(appEl);
    const pageBg = cs.getPropertyValue('--cs-neutral-page').trim();
    document.documentElement.style.setProperty('--mk-bg', pageBg);
    document.querySelector('meta[name="theme-color"]').setAttribute('content', pageBg);
    const surface = cs.getPropertyValue('--cs-neutral-surface').trim();
    const roleOf = x => CsColor.roles(x.seed, { surface, page: pageBg });
    document.getElementById('mkDirs').innerHTML = THEMES.map(x => `<button class="mk-dir" type="button" data-theme="${x.key}" aria-pressed="${x.key === S.theme}"><b aria-hidden="true">${x.key.toUpperCase()}</b><span>${x.name}</span></button>`).join('');
    document.getElementById('mkDirCount').textContent = `${THEMES.indexOf(t) + 1} von ${THEMES.length}`;
    const logo = (x, r) => `<span class="mk-logo" style="background:${r.bgAccent};color:${r.textOnAccent}" aria-hidden="true"><svg viewBox="0 0 24 24">${x.glyph}</svg></span>`;
    document.getElementById('mkApps').innerHTML = APPS.map(x => `<button class="mk-app" type="button" data-app="${x.id}" aria-pressed="${x.id === S.app}">${logo(x, roleOf(x))}${x.name}</button>`).join('');
    document.getElementById('mkCur').innerHTML = `${logo(a, roleOf(a))}<span>${a.name}</span><span class="mk-count">${APPS.indexOf(a) + 1}/${APPS.length}</span>`;
    const full = document.getElementById('mkFull'); if (full) full.href = fullHref();
    document.getElementById('mkAppCount').textContent = `${APPS.indexOf(a) + 1} von ${APPS.length}`;
    mk.querySelectorAll('[data-view]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.view === S.view)));
    mk.querySelectorAll('[data-device]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.device === S.device)));
    const r = roleOf(a);
    document.getElementById('mkNotes').innerHTML = `<h2>${t.key.toUpperCase()} · ${t.name}</h2>
      <h3>Merkmale</h3><ul>${t.points.map(p => `<li>${p}</li>`).join('')}</ul>
      ${t.rules ? `<h3>Regeln dieser Richtung (Vorbild ${t.model})</h3><ul>${t.rules.map(p => `<li>${p}</li>`).join('')}</ul><h3>Quellen</h3><ul>${t.sources.map(([l, u]) => `<li><a href="${u}" target="_blank" rel="noopener">${l}</a></li>`).join('')}</ul>` : ''}
      <h3>${a.name} · ${a.note}</h3><ul><li><span><span class="mk-sw" style="background:${r.bgAccent}"></span>Fläche ${r.bgAccent}, Schrift ${r.checks.onAccent.toFixed(1)}:1</span></li><li><span><span class="mk-sw" style="background:${r.textAccent}"></span>Text ${r.textAccent}, ${r.checks.text.toFixed(1)}:1</span></li>${r.nearNegative ? '<li>Nah am Negativ-Rot: Löschen nur als Quiet-Text</li>' : ''}</ul>
      <h3>Zum Ausprobieren</h3><ul><li>Zeile antippen, dann vom linken Rand nach rechts wischen</li><li>Mehr: Sheet ziehen, rastet unter der ersten Kachelreihe und ganz oben</li><li>Aktiven Tab erneut tippen: zur Wurzel, dann nach oben</li><li>Zeile gedrückt halten (oder Rechtsklick): Kontextmenü</li><li>Übersicht, Eingang, Heute: Vorschläge prüfen und übernehmen</li><li>Buchung: Geprüft, Ausblenden mit Widerrufen (Cmd/Strg+Z)</li><li>Übersicht: Aktualisieren zeigt den Ladezustand</li></ul>
      <h3>Regeln für alle Apps</h3><ul><li>Hauptaktion unten angedockt, über der Tab-Leiste, eine pro Seite</li><li>Geld bestätigen (Übernehmen, Bezahlen) in Tinte, nicht in der App-Farbe</li><li>Kopfaktionen getönt in der App-Farbe, nie als gefüllte Pille</li><li>Rot nur für Destruktives (Löschen); Ausblenden und Verwerfen grau</li><li>Löschen steht abgesetzt am Ende der Detailseite, nie neben der Hauptaktion</li><li>KI-Vorschläge: sichere gesammelt übernehmen, unsichere einzeln prüfen; gekennzeichnet nur als Text („Vorschlag“, „unsicher, bitte prüfen“), nie mit Symbol</li><li>Radien 0 / 4 / 6 / 10 / 12, konzentrisch; 16 nur an der Sheet-Oberkante; vollrund nur Avatar, Schalter, Badge und schwebende Leisten</li><li>Schrift 34 / 22 / 17 / 16 / 14, höchstens vier Grössen pro Sicht; 12 nur Tab-Beschriftung</li></ul>
      <h3>Farbe</h3><ul><li>zurückhaltend: App-Farbe nur in Logo, aktivem Tab, Hauptknopf und Punkten</li><li>ausgewogen (Standard): dazu Kennzahlen, Sektionsköpfe, Auswahl, Links, Kopfaktion, Fortschritt und app-eigene Symbole in der App-Palette, aktiver Tab mit gefülltem Symbol</li><li>kräftig: dazu Seite, Kopf- und Tab-Leiste im getönten App-Grund, Karten bleiben weiss; Kennzahl-Karte getönt, Links und Chevrons in App-Farbe</li><li>Kategorien behalten immer ihre Datenfarben; ${t.rules ? 'Glas, Ton und Raster nur nach den Regeln dieser Richtung' : 'nie Verläufe, Glas, dunkle Flächen oder farbige Kartenränder; getönte Gründe nur in kräftig'} (Regel für A bis C)</li></ul>`;
  }
  mk.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.theme) { S.theme = b.dataset.theme; return mockChange(); }
    if (b.dataset.app) { switchApp(b.dataset.app); return; }
    if (b.dataset.view) { S.view = b.dataset.view; return mockChange(); }
    if (b.dataset.device) { S.device = b.dataset.device; return mockChange(); }
    if (b.dataset.farbe) { setFarbe(b.dataset.farbe); const full = document.getElementById('mkFull'); if (full) full.href = fullHref(); return; }
    if (b.dataset.step === 'theme') { const i = THEMES.findIndex(x => x.key === S.theme); S.theme = THEMES[(i + Number(b.dataset.by) + THEMES.length) % THEMES.length].key; return mockChange(); }
    if (b.dataset.step === 'app') { const i = APPS.findIndex(x => x.id === S.app); return switchApp(APPS[(i + Number(b.dataset.by) + APPS.length) % APPS.length].id); }
    if (b.id === 'mkNotesBtn') { S.notesOpen = !S.notesOpen; b.setAttribute('aria-expanded', String(S.notesOpen)); document.getElementById('mkNotes').classList.toggle('is-open', S.notesOpen); }
  });
  /* Vollbild: dieselbe Richtung, App und Sicht im Prototyp ohne Entwurfs-Leiste */
  const fullHref = () => `../${S.theme}/index.html${FARBE === 'ausgewogen' ? '' : `?farbe=${FARBE}`}#${S.app}/${S.tab}${S.view === 'app' ? stack().map(e => '/' + e.route).join('') : ''}`;
  document.getElementById('mkFull')?.addEventListener('click', e => { e.currentTarget.href = fullHref(); });
  function switchApp(id) { S.app = id; S.tab = 'home'; S.navDepth = 0; mockChange(); }
  function mockChange() {
    const fk = document.activeElement && mk.contains(document.activeElement) ? [...document.activeElement.attributes].filter(x => /^data-(theme|app|view|device|step|by)$/.test(x.name)).map(x => `[${x.name}="${x.value}"]`).join('') : '';
    S.navDepth = 0;
    history.replaceState(null, '', hashOf());
    render();
    if (fk) mk.querySelector(fk)?.focus();
  }

  /* =================== App-Schnittstelle =================== */
  /* Jede App liegt in apps/<id>.js und registriert sich vor app.js:
       (self.CsAppDefs ||= {}).<id> = (cs) => ({ tabs, more, routes, roots, details, suggest, menus, swipes, actions, api })
     tabs     [{ id, label, icon, badge? }]          Tab-Leiste
     more     [{ label, icon, badge?, action?, id? }] Kacheln im „Mehr“-Sheet und Einträge der Seitenleiste; badge: Zahl
                                                      oder Funktion (Zähler an der Kachel); action/id: eigenes data-action
     moreExtra () => html                             App-Bereich im Mehr-Sheet unter den Kacheln (Listenzeilen, Segment,
                                                      Knöpfe), vor Profil und Einstellungen
     moreTop  () => html                              App-eigene Profilzeile oben im Mehr-Sheet (über den Kacheln); ersetzt
                                                      dann die Profilzeile der Shell unten
     bar      { search, fab, moreBadge }              Knopf neben der Leiste; moreBadge: Zähler am Mehr-Tab (Zahl oder
                                                      Funktion), fehlt er, gilt die Summe der Kachel-Badges
     KI-Ort   cs.kiPlace(app, html, { key, radius }) Ort, an dem die KI arbeitet (Eingabe, Karte, Zeile). Solange sie
              cs.kiRun(app, ms)                       arbeitet: Klasse is-thinking, aria-busy; Text überall
              cs.kiThinking(app)                      ([data-ki-busy] / [data-ki-done] im Inhalt), E: Lichtkante, F: leise
     routes   { art: id => bool }                     Detail-Routen „art:id“ (gelten nur in dieser App)
              { art: { apps: [...], exists } }       oder in mehreren Apps (Paper-Dokument)
     roots    { tab: () => Modell }                   Startseite je Tab
     details  { art: id => Modell }                   Detailseite je Route
     suggest  { sub, intro, list }                    Agent-Vorschläge (optional)
     menus    { art: id => { label, groups } }        Kontextmenü je data-menu="art:id"
     swipes   { art: { remove(id), done(id) } }       Wischen auf .cs-li--swipe
     actions  { name: (button, id) => … }             data-action
     api      { … }                                   was andere Apps und das Kit brauchen: cs.app('<id>').thumb(…)
     cs enthält die Helfer unten. Eine App-Datei ändert nie app.js. */
  const DEFS = self.CsAppDefs || {};
  const API = {};
  const appApi = id => API[id] || {};
  const cs = {
    D, S, appEl, RM, NB, NNB, MINUS, EUR, MON, MONL, WD, TODAY,
    n2, n0, dt, days, short, dayLabel, shy, esc, sum, pct, q,
    I, dataVars, ichip, ownChip, mark, initials, chev, sr, dot, row, group, nid, section, sideText, sideLink, stats, chips, search, noHits, segment, btn, capsule, kv, status, empty, prose, profileBtn,
    filt, hrefFor, hashOf, stack, isWide, variant, ms,
    go, back, backThen, topPage, pages, refreshPage, refreshTop, refreshKeepFocus, updateTabbar, flip,
    toast, live, setBusy, removeRow, removeFromDetail, collapseLi,
    openSheet, closeSheet, listSheet, confirmSheet,
    suggestEntry, suggestList, kiPlace, kiRun, kiThinking,
    app: appApi,
  };
  APPS.forEach(({ id }) => {
    const make = DEFS[id];
    if (!make) return;
    const d = make(cs);
    TABS[id] = d.tabs; MORE[id] = d.more || []; NOMORE[id] = d.moreTab === false; BAR[id] = d.bar || {};
    if (d.moreExtra) EXTRA[id] = d.moreExtra;
    if (d.moreTop) TOP[id] = d.moreTop;
    ROOTS[id] = d.roots;
    if (d.suggest) SUGGEST[id] = d.suggest;
    Object.entries(d.routes || {}).forEach(([k, r]) => { ROUTES[k] = typeof r === 'function' ? { apps: [id], exists: r } : r; });
    Object.assign(DETAILS, d.details || {});
    Object.assign(MENUS, d.menus || {});
    Object.assign(SWIPES, d.swipes || {});
    Object.assign(ACTIONS, d.actions || {});
    API[id] = d.api || {};
  });

  /* =================== Start =================== */
  applyState(parseHash(location.hash));
  render();
  if (PROTO) {
    let raf = 0;
    addEventListener('scroll', () => {
      S.lastScroll = performance.now();
      const t = topPage(); if (!t || !inFlow(t)) return;
      if (t._key) S.scroll.set(t._key, window.scrollY);
      if (!raf) raf = requestAnimationFrame(() => { raf = 0; t._update && t._update(); });
    }, { passive: true });
    if (PARAMS.get('open') === 'more') setTimeout(() => openSheet(appEl.querySelector('[data-action="more"]')), 60);
  }
  addEventListener('resize', () => { pages().forEach(p => { sizeResults(p); p._update && p._update(); }); if (S.sheetOpen && !isWide() && !PROTO) { const sh = appEl.querySelector('.cs-sheet'); SH.H = layer().clientHeight - sh.offsetTop; SH.med = SH.kind === 'more' ? Math.max(0, SH.H - moreVisible(sh)) : 0; setSheetY(SH.med); } });
  document.fonts && document.fonts.ready.then(() => pages().forEach(p => p._update && p._update()));
})();
