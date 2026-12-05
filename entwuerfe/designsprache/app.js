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

  /* =================== Format (de-CH, echtes Minus, € mit festem Leerzeichen) =================== */
  const nf2 = new Intl.NumberFormat('de-CH', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const nf0 = new Intl.NumberFormat('de-CH', { maximumFractionDigits: 0 });
  const NB = ' ', MINUS = '−';
  const q = s => s.replace(/'/g, '’');
  const n2 = (v, sign) => (v < 0 ? MINUS : sign && v > 0 ? '+' : '') + q(nf2.format(Math.abs(v)));
  const n0 = v => (v < 0 ? MINUS : '') + q(nf0.format(Math.abs(Math.round(v))));
  const EUR = '<span class="cs-unit">&nbsp;€</span>';
  const MON = ['Jan.', 'Feb.', 'März', 'Apr.', 'Mai', 'Juni', 'Juli', 'Aug.', 'Sept.', 'Okt.', 'Nov.', 'Dez.'];
  const MONL = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'];
  const WD = ['So.', 'Mo.', 'Di.', 'Mi.', 'Do.', 'Fr.', 'Sa.'];
  const dt = s => { const [y, m, d] = s.split('-').map(Number); return new Date(Date.UTC(y, m - 1, d)); };
  const TODAY = dt(D.today);
  const days = s => Math.round((dt(s) - TODAY) / 864e5);
  const short = s => { const d = dt(s); return `${d.getUTCDate()}.${NB}${MON[d.getUTCMonth()]}`; };
  const dayLabel = s => { const n = days(s); if (n === 0) return 'Heute'; if (n === -1) return 'Gestern'; const d = dt(s); return `${WD[d.getUTCDay()]}, ${d.getUTCDate()}.${NB}${MON[d.getUTCMonth()]}`; };
  /* Weiche Trennstellen für lange Komposita in schmalen Kacheln: nicht jede Engine trennt Deutsch (WebKit unter Linux nicht). */
  const shy = (s) => s.replace(/(kosten|beitrags|lohn|steuer)((?:ab)?rechnung)/gi, '$1\u00AD$2').replace(/(neben)(kosten)/gi, '$1\u00AD$2').replace(/(zahn)(reinigung)/gi, '$1\u00AD$2');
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
      return `<div class="cs-kv__row"><dt>${r.k}</dt><dd>${val}</dd></div>`;
    }).join('')}</dl>`;
  }
  const status = (label, tone, ic) => `<span class="cs-status" style="--c:var(--cs-color-text-${tone})">${ic ? I(ic) : ''}${label}</span>`;
  const empty = (ic, text, action = '') => `<div class="cs-empty">${I(ic)}<p>${text}</p>${action}</div>`;

  /* =================== Zustand =================== */
  const TABS = {
    finance: [{ id: 'home', label: 'Übersicht', icon: 'house' }, { id: 'list', label: 'Buchungen', icon: 'arrows', badge: () => bookings().filter(b => b.isNew && !S.checked.has(b.id)).length }, { id: 'goals', label: 'Ziele', icon: 'target' }],
    paper: [{ id: 'home', label: 'Eingang', icon: 'inbox', badge: () => docs().filter(d => isNewDoc(d)).length }, { id: 'list', label: 'Dokumente', icon: 'file' }, { id: 'due', label: 'Fristen', icon: 'calendar' }],
    omni: [{ id: 'home', label: 'Heute', icon: 'sun' }, { id: 'tasks', label: 'Aufgaben', icon: 'listChecks' }, { id: 'mail', label: 'Mail', icon: 'mail', badge: () => mails().filter(m => m.unread && !S.read.has(m.id)).length }],
    cook: [{ id: 'home', label: 'Woche', icon: 'calendar' }, { id: 'list', label: 'Rezepte', icon: 'chefHat' }, { id: 'shop', label: 'Einkauf', icon: 'cart', badge: () => D.cook.shopping.filter(s => !S.shop.has(s.id)).length }],
    read: [{ id: 'home', label: 'Neu', icon: 'newspaper', badge: () => D.read.articles.filter(a => a.unread && !S.read.has(a.id)).length }, { id: 'list', label: 'Artikel', icon: 'book' }, { id: 'sources', label: 'Quellen', icon: 'rss' }],
  };
  const MORE = { finance: D.finance.more, paper: D.paperMore, omni: D.omni.more, cook: D.cook.more, read: D.read.more };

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
  const ROUTE_RE = /^(booking|account|doc|receipt|cat|goal|mail|recipe|article|source|kind|suggest|folder|day):[\w%.-]+$|^profil$/;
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
    const [k, id] = r.split(':');
    if (r === 'profil') return true;
    const has = {
      booking: () => app === 'finance' && D.finance.bookings.some(b => String(b.id) === id),
      cat: () => app === 'finance' && D.finance.bookings.some(b => String(b.id) === id),
      receipt: () => app === 'finance' && D.finance.bookings.some(b => String(b.id) === id && b.receipt),
      account: () => app === 'finance' && D.finance.accounts.some(a => a.id === id),
      goal: () => app === 'finance' && D.finance.goals.some(g => g.id === id),
      doc: () => (app === 'paper' || app === 'finance' || app === 'omni') && D.docs.some(d => d.id === id),
      kind: () => app === 'paper' && !!D.docKinds[id],
      mail: () => app === 'omni' && D.omni.mails.some(m => m.id === id),
      recipe: () => app === 'cook' && D.cook.recipes.some(x => x.id === id),
      article: () => app === 'read' && D.read.articles.some(x => x.id === id),
      source: () => app === 'read' && !!D.read.sources[id],
      suggest: () => id === app && ['finance', 'paper', 'omni'].includes(app),
      folder: () => app === 'paper' && D.docs.some(d => d.id === id),
      day: () => app === 'omni' && id === 'heute',
    }[k];
    return !!has && has();
  }

  /* =================== Daten-Helfer =================== */
  const bookings = () => D.finance.bookings.filter(b => !S.hidden.has(b.id));
  const docs = () => D.docs.filter(d => !S.gone.has(d.id));
  const isNewDoc = d => d.isNew && !S.filed.has(d.id);
  const mails = () => D.omni.mails.filter(m => !S.gone.has(m.id));
  const tasks = () => D.omni.tasks.concat(S.extraTasks).filter(t => !S.taskGone.has(t.id)).map(t => (S.later.has(t.id) ? { ...t, when: 'Diese Woche', due: 'morgen', tone: null } : t));
  const catOf = b => D.finance.cats[S.cats[b.id] || b.cat];
  const acc = id => D.finance.accounts.find(a => a.id === id);
  const docById = id => D.docs.find(d => d.id === id);
  const markName = id => (Art.MARKS[id] || {}).name || '';
  const kindIcon = k => D.docKinds[k] || 'file';

  function bookingRow(b, key = `booking:${b.id}`) {
    const c = catOf(b);
    return row({ key, push: `booking:${b.id}`, menu: `booking:${b.id}`, lead: ichip(c.icon, c.data), title: esc(b.who), dot: b.isNew && !S.checked.has(b.id),
      sub: `<span>${c.name}</span>`, value: n2(b.amount, true), tone: b.amount > 0 ? 'cs-tone-positive' : '', cls: 'cs-row--double' });
  }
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
    /* Titel einzeilig, Status in der Metazeile, rechts nur der Betrag */
    const from = esc(markName(d.from).replace(/^Hausverwaltung |^Stadtwerke /, ''));
    /* Status zuerst, damit er bei schmaler Breite nicht abgeschnitten wird */
    const st = due ? `<b class="cs-row__status ${due.tone}">${due.icon === 'alert' ? I('alert', 'cs-i cs-i--inline') : ''}${due.short}</b> · ` : `${short(d.date)} · `;
    return row({ key: `doc:${d.id}`, push: `doc:${d.id}`, menu: `doc:${d.id}`, lead: thumb(d), title: esc(d.title), dot: isNewDoc(d),
      sub: `${I(kindIcon(d.kind))}<span>${st}${from}</span>${sr(`, ${d.pages} ${d.pages === 1 ? 'Seite' : 'Seiten'}`)}`,
      value: d.amount != null ? n2(d.amount, true) : '', tone: d.amount > 0 ? 'cs-tone-positive' : '', cls: 'cs-row--thumb' });
  }
  function mailRow(m) {
    const unread = m.unread && !S.read.has(m.id);
    return row({ key: `mail:${m.id}`, push: `mail:${m.id}`, menu: `mail:${m.id}`, lead: m.mark ? mark(m.mark) : initials(m.initials), title: esc(m.from), dot: unread, unread,
      sub: `${m.attachment ? I('clip') + sr('Mit Anhang, ') : ''}<span>${esc(m.subject)}</span>`, meta: m.time, cls: 'cs-row--double' });
  }
  function taskRow(t) {
    const on = S.done.has(t.id);
    const tone = t.tone === 'negative' ? 'cs-tone-negative' : t.due === 'heute' ? 'cs-tone-warning' : '';
    /* Wischen: rechts erledigt, links Morgen und Löschen. Zweiter Weg: Kontextmenü (Gedrückt halten, Shift+F10) */
    const acts = `<span class="cs-swipe__done" aria-hidden="true">${I('check')}<span>${on ? 'Offen' : 'Erledigt'}</span></span><span class="cs-swipe__acts" aria-hidden="true"><button type="button" tabindex="-1" class="cs-swipe__btn cs-swipe__btn--later" data-action="task-later" data-id="${t.id}">${I('sunrise')}<span>Morgen</span></button><button type="button" tabindex="-1" class="cs-swipe__btn cs-swipe__btn--delete" data-action="task-delete" data-id="${t.id}">${I('trash')}<span>Löschen</span></button></span>`;
    return row({ key: `task:${t.id}`, action: 'task', id: t.id, menu: `task:${t.id}`, liCls: 'cs-li--swipe', after: acts, attrs: `role="checkbox" aria-checked="${on}"`, lead: `<span class="cs-check">${I('check')}</span>`,
      title: esc(t.title), wrap: true, sub: `<span>${esc(t.list)} · <b class="cs-row__status ${on ? '' : tone}">${t.tone === 'negative' ? I('alert', 'cs-i cs-i--inline') : ''}${esc(t.due)}</b></span>`, cls: 'cs-row--double cs-row--check' });
  }
  function eventRow(e) {
    return row({ key: `event:${e.id}`, push: 'day:heute', lead: `<span class="cs-evtime"><b>${e.from}</b><span>${e.to}</span></span>`, title: esc(e.title), sub: `${I('mapPin')}<span>${esc(e.place)}</span>`, cls: 'cs-row--double cs-row--event', liCls: 'cs-li--event', attrs: `style="--c:var(--cs-color-data-${e.data})"` });
  }
  function articleRow(a) {
    const unread = a.unread && !S.read.has(a.id);
    return row({ key: `article:${a.id}`, push: `article:${a.id}`, lead: `<span class="cs-cover cs-cover--sq">${Art.article(a.scene, a.id)}</span>`, title: esc(a.title), wrap: true, dot: unread,
      sub: `<span>${esc(D.read.sources[a.src].name)} · ${a.min}${NB}Min.</span>`, cls: 'cs-row--media' });
  }
  function recipeCard(r) {
    return `<li><a class="cs-card" href="${hrefFor(`recipe:${r.id}`)}" data-push="recipe:${r.id}" data-fk="recipe:${r.id}"><span class="cs-cover cs-cover--43">${Art.food(r.art, r.id)}</span><span class="cs-card__title">${esc(r.title)}</span><span class="cs-card__meta">${I('timer')}${r.min}${NB}Min. · ${r.kcal}${NB}kcal</span></a></li>`;
  }

  /* =================== Vorschläge (Agent) =================== */
  /* Ein Vorschlag ist eine normale Listenzeile: Vorher → Nachher, eine Zeile Begründung, Quelle antippbar.
     Übernehmen ist rückgängig machbar (Toast mit Widerrufen). Geld und Versand nur nach Bestätigungs-Sheet.
     Unsicherheit nur als Label „Bitte prüfen“, nie als Prozentwert. */
  const FOLDERS = ['Versicherungen › Auto', 'Versicherungen › Hausrat', 'Lohn 2026', 'Wohnung', 'Steuern 2025', 'Verträge'];
  const folderOf = d => S.folders[d.id] || (d.kind === 'Versicherung' ? 'Versicherungen' : d.kind === 'Steuer' ? 'Steuern 2025' : d.kind === 'Lohn' ? 'Eingang' : isNewDoc(d) ? 'Eingang' : 'Wohnung');
  const SUGGEST = {
    finance: {
      sub: 'Kategorien für neue Buchungen', intro: 'Erkannt aus deinen Buchungen. Nichts ändert sich, bevor du übernimmst.',
      list: () => D.finance.bookings.filter(b => b.cat === 'offen' && !S.cats[b.id] && !S.hidden.has(b.id) && !S.dismissed.has(`fin${b.id}`)).map(b => {
        const g = D.finance.cats[b.guess];
        return { id: `fin${b.id}`, ref: b.id, lead: ichip('tag', 0), title: esc(b.who), value: n2(b.amount, true), from: 'Ohne Kategorie',
          to: `<i class="cs-kv__swatch" style="--c:var(--cs-color-data-${g.data})" aria-hidden="true"></i>${g.name}`, why: b.why, unsure: b.unsure,
          src: { push: `booking:${b.id}`, icon: 'receipt', label: `Buchung vom ${short(b.day)} · ${esc(b.purpose)}` },
          apply: () => { S.cats[b.id] = b.guess; }, undo: () => { delete S.cats[b.id]; }, done: `Kategorie: ${g.name}`,
          edit: () => go(`cat:${b.id}`, `btn:sg-edit:fin${b.id}`) };
      }),
    },
    paper: {
      sub: 'Ablage und Zahlung', intro: 'Erkannt aus deinen Dokumenten. Nichts ändert sich, bevor du übernimmst.',
      list: () => D.paperSuggest.filter(x => !S.applied.has(x.id) && !S.dismissed.has(x.id) && !S.gone.has(x.doc)).map(x => {
        const d = docById(x.doc);
        const pay = x.kind === 'pay';
        return { id: x.id, lead: thumb(d), title: esc(d.title), value: pay ? n2(d.amount, true) : '', from: pay ? 'Offen' : esc(folderOf(d)),
          to: pay ? `${I('euro', 'cs-i cs-i--inline')}Zahlung vormerken` : `${I('folder', 'cs-i cs-i--inline')}${esc(x.to)}`, why: x.why, unsure: x.unsure,
          src: { push: `doc:${d.id}`, icon: 'file', label: `${esc(markName(d.from))} · ${d.pages}${NB}${d.pages === 1 ? 'Seite' : 'Seiten'}` },
          consequential: pay,
          apply: () => { S.applied.add(x.id); if (pay) S.planned.add(d.id); else S.folders[d.id] = x.to; },
          undo: () => { S.applied.delete(x.id); if (pay) S.planned.delete(d.id); else delete S.folders[d.id]; },
          done: pay ? 'Zahlung vorgemerkt' : `Abgelegt in ${x.to}`,
          sheet: pay ? () => ({ title: 'Zahlung vormerken?', ok: 'Vormerken', busy: 'Wird vorgemerkt …', icon: 'check', money: true,
            rows: [{ k: 'Empfänger', v: esc(markName(d.from)) }, { k: 'Fällig', v: short(d.due) }, { k: 'Konto', v: 'Girokonto', lead: mark('linden', 'cs-mark--xs') }],
            fields: [{ id: 'amount', label: 'Betrag in €', value: n2(-d.amount), inputmode: 'decimal' }],
            note: 'Die Zahlung geht erst raus, wenn du sie in der Bank freigibst.' }) : null,
          edit: pay ? null : () => go(`folder:${d.id}`, `btn:sg-edit:${x.id}`) };
      }),
    },
    omni: {
      sub: 'Aus deinen Mails', intro: 'Erkannt aus deinen Mails. Nichts wird angelegt oder gesendet, bevor du übernimmst.',
      list: () => D.omni.suggest.filter(x => !S.applied.has(x.id) && !S.dismissed.has(x.id) && !S.gone.has(x.mail)).map(x => {
        const m = D.omni.mails.find(y => y.id === x.mail);
        const ic = { task: 'listChecks', event: 'calendarPlus', reply: 'send' }[x.kind];
        return { id: x.id, lead: m.mark ? mark(m.mark) : initials(m.initials), title: esc(x.title), from: esc(x.from), to: `${I(ic, 'cs-i cs-i--inline')}${esc(x.to)}`, why: x.why, unsure: x.unsure,
          src: { push: `mail:${m.id}`, icon: 'mail', label: `Mail von ${esc(m.from)} · ${m.time}` },
          consequential: x.kind === 'reply',
          apply: () => { S.applied.add(x.id); if (x.kind === 'task') S.extraTasks.push({ id: `x${x.id}`, title: x.title, when: 'Diese Woche', due: x.due, list: x.list, data: 6 }); if (x.kind === 'reply') { S.sent.add(m.id); S.read.add(m.id); } },
          undo: () => { S.applied.delete(x.id); S.extraTasks = S.extraTasks.filter(t => t.id !== `x${x.id}`); if (x.kind === 'reply') { S.sent.delete(m.id); S.read.delete(m.id); } },
          done: { task: 'Aufgabe angelegt', event: 'Termin eingetragen', reply: 'Mail gesendet' }[x.kind],
          sheet: () => x.kind === 'reply'
            ? { title: 'Mail senden?', ok: 'Senden', busy: 'Wird gesendet …', icon: 'send', rows: [{ k: 'An', v: esc(m.from) }, { k: 'Betreff', v: `Re: ${esc(m.subject)}` }],
                fields: [{ id: 'text', label: 'Text', value: x.text, area: true }], note: 'Gesendet wird erst, wenn du auf Senden tippst.' }
            : x.kind === 'task'
              ? { title: 'Aufgabe anlegen', ok: 'Fertig', busy: 'Wird gespeichert …', icon: 'check', rows: [{ k: 'Liste', v: esc(x.list) }, { k: 'Fällig', v: 'Mi., 9. Dez.' }], fields: [{ id: 'title', label: 'Titel', value: x.title }] }
              : { title: 'Termin eintragen', ok: 'Fertig', busy: 'Wird gespeichert …', icon: 'check', rows: [{ k: 'Kalender', v: 'Familie' }], fields: [{ id: 'title', label: 'Titel', value: x.title }, { id: 'when', label: 'Wann', value: 'Di., 8. Dez., 19:30' }] } };
      }),
    },
  };
  const suggestList = app => (SUGGEST[app] ? SUGGEST[app].list() : []);
  function suggestEntry(app) {
    const n = suggestList(app).length;
    if (!n) return '';
    return `<div class="cs-suggest-entry">${group([row({ key: `suggest:${app}`, push: `suggest:${app}`, lead: I('sparkles', 'cs-i cs-row__icon'), title: `${n} ${n === 1 ? 'Vorschlag' : 'Vorschläge'}`, sub: `<span>${SUGGEST[app].sub}</span>`, cls: 'cs-row--double', liCls: 'cs-li--icon' })])}</div>`;
  }
  function suggestCard(o) {
    const okLabel = o.consequential ? 'Prüfen' : 'Übernehmen';
    return `<li data-id="sg:${o.id}"><div class="cs-suggest">
      <div class="cs-suggest__head"><span class="cs-suggest__lead">${o.lead}</span><span class="cs-suggest__title">${o.title}</span>${o.value ? `<span class="cs-suggest__value">${o.value}</span>` : ''}</div>
      <p class="cs-suggest__change"><span class="cs-suggest__from">${o.from}</span>${I('arrowRight', 'cs-i cs-suggest__arrow')}<span class="cs-sr"> wird zu </span><span class="cs-suggest__to">${o.to}</span></p>
      <p class="cs-suggest__why">${o.unsure ? `<span class="cs-suggest__check">${I('alert', 'cs-i')}Bitte prüfen.</span> ` : ''}${o.why}</p>
      <a class="cs-suggest__src" href="${hrefFor(o.src.push)}" data-push="${o.src.push}" data-fk="src:${o.id}">${I(o.src.icon)}<span>${o.src.label}</span>${chev()}</a>
      <div class="cs-suggest__actions">${btn(okLabel, { kind: 'secondary cs-btn--accept', action: 'sg-ok', id: o.id, compact: true, fk: `btn:sg-ok:${o.id}` })}${o.edit || o.sheet ? btn('Ändern', { kind: 'quiet', action: 'sg-edit', id: o.id, compact: true, fk: `btn:sg-edit:${o.id}` }) : ''}${btn('Verwerfen', { kind: 'quiet cs-btn--muted', action: 'sg-no', id: o.id, compact: true, fk: `btn:sg-no:${o.id}` })}</div>
    </div></li>`;
  }

  /* =================== Seiten-Modelle =================== */
  /* Modell: { title, count, h1: 'bar'|'hero', html, sticky, results, footer, actions, wide } */
  const profileBtn = () => `<button class="cs-icon-button" type="button" data-push-btn="profil" aria-label="Profil, ${D.person.name}" data-fk="btn:profil"><span class="cs-avatar" data-initials="${D.person.initials}" aria-hidden="true"></span></button>`;

  function rootModel(app, tab) {
    const f = ROOTS[app][tab];
    const m = f();
    m.h1 = 'bar';
    m.actions = (m.actions || '') + profileBtn();
    return m;
  }

  const ROOTS = {
    finance: {
      home() {
        const F = D.finance;
        const total = sum(F.accounts, a => a.balance);
        const dec = bookings().filter(b => b.day >= '2026-12-01' && b.amount < 0);
        const spent = -sum(dec, b => b.amount);
        const due = docs().filter(d => d.due && d.amount < 0 && !S.paid.has(d.id));
        const byCat = {};
        dec.forEach(b => { const k = S.cats[b.id] || b.cat; byCat[k] = (byCat[k] || 0) - b.amount; });
        const parts = Object.entries(byCat).sort((a, b) => b[1] - a[1]);
        const label = parts.map(([k, v]) => `${F.cats[k].name} ${n2(v)}`).join(', ');
        const chart = `<div class="cs-group"><div class="cs-chart"><div class="cs-chart__bar" role="img" aria-label="Ausgaben nach Kategorie: ${label}">${parts.map(([k, v]) => `<span style="--c:var(--cs-color-data-${F.cats[k].data});flex:${v}"></span>`).join('')}</div><ul class="cs-legend" role="list">${parts.map(([k, v]) => `<li style="--c:var(--cs-color-data-${F.cats[k].data})"><i aria-hidden="true"></i><span class="cs-legend__name">${F.cats[k].name}</span><span class="cs-legend__value">${n2(v)}</span></li>`).join('')}</ul></div></div>`;
        const accRows = F.accounts.map(a => row({ key: `account:${a.id}`, push: `account:${a.id}`, lead: mark(a.mark), title: `${a.name}${sr(', ' + a.bank)}`,
          sub: a.sub ? `<span>${esc(a.sub).replace(/^(\+[\d.]+) %/, '<span class="cs-tone-positive">$1&nbsp;%</span>').replace(' %', '&nbsp;%').replace(/(\d+\.) /, '$1&nbsp;')}</span>` : '',
          value: n2(a.balance), cls: 'cs-row--double' }));
        return {
          title: 'Übersicht', wide: true,
          actions: `<button class="cs-icon-button" type="button" data-action="refresh" aria-label="Aktualisieren" data-fk="btn:refresh">${I('refresh')}</button>`,
          html: `${stats([
            { label: 'Kontostand', value: `${n0(total)}${EUR}`, delta: `${F.accounts.length} Konten`, deltaTone: 'cs-muted' },
            { label: 'Ausgaben Dez.', value: `${n0(spent)}${EUR}`, delta: `<span aria-hidden="true">−12${NB}%${NB}zu${NB}Nov.</span>${sr('12 Prozent weniger als im November')}`, deltaTone: 'cs-tone-positive' },
            { label: 'Fällig', value: `${due.length}`, delta: `${n2(sum(due, d => -d.amount))}${NB}€`, deltaTone: 'cs-muted' },
          ])}
          ${suggestEntry('finance')}
          <div class="cs-start-grid"><div>
            ${section('Konten', sideText(`${F.accounts.length} Konten`))}${group(accRows)}
            ${section('Fällig', sideText(n2(sum(due, d => d.amount))))}${group(due.map(d => docRow(d)))}
          </div><div>
            ${section('Ausgaben Dezember', sideText(n2(spent)))}${chart}
            ${section('Neueste Buchungen', sideLink('Alle', 'list', 'Buchungen'))}${group(bookings().slice(0, 4).map(b => bookingRow(b, `booking:${b.id}:home`)))}
          </div></div>`,
        };
      },
      list() {
        const st = filt('list');
        const cs = [{ id: 'all', label: 'Alle' }, { id: 'new', label: 'Neu' }, { id: 'in', label: 'Eingänge' }, { id: 'essen', label: 'Lebensmittel' }, { id: 'mobil', label: 'Mobilität' }, { id: 'frei', label: 'Freizeit' }, { id: 'abo', label: 'Abos' }];
        const match = b => {
          const c = st.chip;
          if (c === 'new' && !(b.isNew && !S.checked.has(b.id))) return false;
          if (c === 'in' && b.amount <= 0) return false;
          if (!['all', 'new', 'in'].includes(c) && (S.cats[b.id] || b.cat) !== c) return false;
          const t = st.q.trim().toLowerCase();
          return !t || `${b.who} ${b.purpose} ${catOf(b).name}`.toLowerCase().includes(t);
        };
        cs.forEach(c => { const keep = st.chip; st.chip = c.id; const q0 = st.q; st.q = ''; c.count = bookings().filter(match).length; st.chip = keep; st.q = q0; });
        return {
          title: 'Buchungen', count: bookings().length,
          sticky: search('Buchungen durchsuchen', st.q, st.searching) + chips(cs, st.chip),
          results: () => {
            const list = bookings().filter(match);
            if (!list.length) return noHits(st, 'Keine Buchung');
            const daysMap = new Map();
            list.forEach(b => { if (!daysMap.has(b.day)) daysMap.set(b.day, []); daysMap.get(b.day).push(b); });
            return `<div class="cs-listmeta" role="status">${list.length} ${list.length === 1 ? 'Buchung' : 'Buchungen'}</div>` + [...daysMap].map(([d, bs]) =>
              `<h2 class="cs-dayhead"><span>${dayLabel(d)}</span><span class="cs-dayhead__sum">${n2(sum(bs, b => b.amount), true)}</span></h2>${group(bs.map(b => bookingRow(b)))}`).join('');
          },
        };
      },
      goals() {
        const st = filt('goals');
        const seg = st.seg || 'active';
        const G = D.finance.goals;
        const saved = sum(G, g => g.have), rate = sum(G, g => g.rate);
        return {
          title: 'Ziele',
          html: `${stats([{ label: 'Gespart', value: `${n0(saved)}${EUR}` }, { label: 'Monatlich', value: `${n0(rate)}${EUR}` }, { label: 'Aktive Ziele', value: `${G.length}` }])}
            <div class="cs-seg-wrap">${segment([{ id: 'active', label: 'Aktiv' }, { id: 'done', label: 'Erreicht' }], seg, 'Ziele filtern')}</div>
            <div data-seg-panel>${seg === 'active'
              ? group(G.map(g => { const p = Math.round(g.have / g.want * 100); return row({ key: `goal:${g.id}`, push: `goal:${g.id}`, lead: ownChip(g.icon, g.data), title: g.name,
                  sub: `<span>${n2(g.rate).replace('.00', '')} pro Monat</span>`, value: n2(g.have).replace('.00', ''), meta: `von ${n0(g.want)}`, cls: 'cs-row--goal',
                  extra: `<span class="cs-progressbar" role="progressbar" aria-label="${g.name}" aria-valuenow="${p}" aria-valuemin="0" aria-valuemax="100" style="--c:var(--cs-color-data-${g.data})"><span style="width:${p}%"></span></span>` }); }))
              : empty('target', 'Noch kein Ziel erreicht. Das nächste ist Geschenke, 78 % geschafft.', btn('Ziel anlegen', { kind: 'secondary', action: 'toast', id: 'Neues Ziel: im Entwurf nicht ausgebaut', icon: 'plus', compact: true }))}</div>`,
        };
      },
    },
    paper: {
      home() {
        const neu = docs().filter(d => isNewDoc(d));
        const recent = neu.concat(docs().filter(d => !isNewDoc(d)).slice(0, 2)); /* Kopfzahl = sichtbare Karten */
        const due = docs().filter(d => dueInfo(d)).sort((a, b) => a.due.localeCompare(b.due));
        const kinds = Object.keys(D.docKinds);
        return {
          title: 'Eingang', count: neu.length,
          actions: capsule('Scannen', { action: 'toast', id: 'Kamera zum Scannen: im Entwurf nicht ausgebaut', icon: 'scan' }),
          html: `${stats([{ label: 'Neu', value: `${neu.length}` }, { label: 'Fällig', value: `${due.length}`, delta: `${n2(-sum(due, d => d.amount || 0))}${NB}€`, deltaTone: 'cs-muted' }, { label: 'Überfällig', value: `${due.filter(d => days(d.due) < 0).length}` }])}
            ${suggestEntry('paper')}
            <div class="cs-start-grid"><div>
            ${section('Zuletzt eingegangen', sideText(`${recent.length}${NB}Dokumente${neu.length ? `, ${neu.length}${NB}neu` : ''}`))}
            <ul class="cs-previews" role="list">${recent.map(d => `<li><a class="cs-preview" href="${hrefFor(`doc:${d.id}`)}" data-push="doc:${d.id}" data-fk="preview:${d.id}">${thumb(d, 'cs-thumb--md')}<span class="cs-preview__title">${shy(esc(d.title))}</span><span class="cs-preview__meta">${isNewDoc(d) ? dot() : ''}<span class="cs-preview__metatext">${short(d.date)} · ${d.pages}${NB}S.</span></span></a></li>`).join('')}</ul>
            ${section('Fällig', sideLink('Alle', 'due', 'Fristen'))}${group(due.map(d => docRow(d)))}
            </div><div>
            ${section('Nach Art')}${group(kinds.map((k, i) => row({ key: `kind:${k}`, push: `kind:${k}`, lead: ownChip(D.docKinds[k], [1, 3, 6, 7, 5][i]), title: k, value: `${docs().filter(d => d.kind === k).length}`, tone: 'cs-muted' })))}
            </div></div>`,
        };
      },
      list() {
        const st = filt('list');
        const cs = [{ id: 'all', label: 'Alle' }, { id: 'new', label: 'Neu' }, ...Object.keys(D.docKinds).map(k => ({ id: k, label: k }))];
        const match = (d, c = st.chip, t = st.q) => (c === 'all' || (c === 'new' ? isNewDoc(d) : d.kind === c)) && (!t.trim() || `${d.title} ${markName(d.from)} ${d.kind}`.toLowerCase().includes(t.trim().toLowerCase()));
        cs.forEach(c => { c.count = docs().filter(d => match(d, c.id, '')).length; });
        return {
          title: 'Dokumente', count: docs().length,
          sticky: search('Dokumente durchsuchen', st.q, st.searching) + chips(cs, st.chip),
          results: () => {
            /* Suchansicht: leeres Feld im Suchmodus zeigt „Zuletzt gesucht“ statt der Liste */
            if (st.searching && !st.q.trim()) {
              const rec = S.recent.paper;
              if (!rec.length) return `<div class="cs-empty">${I('search')}<p>Suche nach Titel, Absender oder Art, zum Beispiel „Versicherung“.</p></div>`;
              return section('Zuletzt gesucht', `<button class="cs-section__link" type="button" data-action="recent-clear" data-fk="btn:recent-clear">Alle löschen</button>`)
                + group(rec.map(t => row({ key: `recent:${t}`, action: 'recent-pick', id: t, lead: I('clock', 'cs-i cs-row__icon'), title: esc(t), trail: I('arrowUpRight', 'cs-i cs-row__chev'), liCls: 'cs-li--icon' })));
            }
            const list = docs().filter(d => match(d)).sort((a, b) => b.date.localeCompare(a.date));
            if (!list.length) return noHits(st, 'Kein Dokument');
            return `<div class="cs-listmeta" role="status">${list.length} ${list.length === 1 ? 'Dokument' : 'Dokumente'}</div>${group(list.map(d => docRow(d)))}`;
          },
        };
      },
      due() {
        const open = docs().filter(d => dueInfo(d));
        const over = open.filter(d => days(d.due) < 0), week = open.filter(d => days(d.due) >= 0 && days(d.due) <= 7), later = open.filter(d => days(d.due) > 7);
        const block = (t, l) => l.length ? section(t, sideText(n2(sum(l, d => d.amount || 0)))) + group(l.map(d => docRow(d))) : '';
        return { title: 'Fristen', count: open.length, html: (block('Überfällig', over) + block('Diese Woche', week) + block('Später', later)) || empty('checkCircle', 'Keine offenen Fristen.') };
      },
    },
    omni: {
      home() {
        const today = tasks().filter(t => t.when === 'Heute');
        const unread = mails().filter(m => m.unread && !S.read.has(m.id));
        return {
          title: 'Heute', wide: true,
          html: `${stats([{ label: 'Heute offen', value: `${today.filter(t => !S.done.has(t.id)).length}` }, { label: 'Ungelesen', value: `${unread.length}` }, { label: 'Überfällig', value: `${today.filter(t => t.tone === 'negative' && !S.done.has(t.id)).length}` }])}
            ${suggestEntry('omni')}
            <div class="cs-start-grid"><div>
            ${section('Kalender', `<a class="cs-section__link" href="${hrefFor('day:heute')}" data-push="day:heute" data-fk="link:day">Tag${sr(' anzeigen')}</a>`)}${group(D.omni.events.filter(e => !e.allDay && e.from >= '10:12').slice(0, 3).map(eventRow))}
            ${section('Aufgaben', sideLink('Alle', 'tasks', 'Aufgaben'))}${group(today.map(taskRow))}
            </div><div>
            ${section('Posteingang', sideLink('Alle', 'mail', 'Mails'))}${group(mails().slice(0, 4).map(mailRow))}
            </div></div>`,
        };
      },
      tasks() {
        const st = filt('tasks');
        const lists = [...new Set(tasks().map(t => t.list))];
        const cs = [{ id: 'all', label: 'Alle', count: tasks().length }, ...lists.map(l => ({ id: l, label: l, count: tasks().filter(t => t.list === l).length }))];
        return {
          title: 'Aufgaben', count: tasks().filter(t => !S.done.has(t.id)).length,
          sticky: chips(cs, st.chip),
          results: () => {
            const l = tasks().filter(t => st.chip === 'all' || t.list === st.chip);
            return ['Heute', 'Diese Woche', 'Später'].map(w => { const g = l.filter(t => t.when === w); return g.length ? section(w, sideText(`${g.filter(t => !S.done.has(t.id)).length} offen`)) + group(g.map(taskRow)) : ''; }).join('');
          },
          actions: capsule('Neu', { action: 'toast', id: 'Neue Aufgabe: im Entwurf nicht ausgebaut', icon: 'plus' }),
        };
      },
      mail() {
        const st = filt('mail');
        const M = mails();
        const cs = [{ id: 'all', label: 'Alle', count: M.length }, { id: 'unread', label: 'Ungelesen', count: M.filter(m => m.unread && !S.read.has(m.id)).length }, { id: 'familie', label: 'Familie', count: M.filter(m => m.tags.includes('familie')).length }, { id: 'att', label: 'Mit Anhang', count: M.filter(m => m.attachment).length }];
        const match = m => (st.chip === 'all' || (st.chip === 'unread' ? m.unread && !S.read.has(m.id) : st.chip === 'att' ? m.attachment : m.tags.includes(st.chip))) && (!st.q.trim() || `${m.from} ${m.subject} ${m.snippet}`.toLowerCase().includes(st.q.trim().toLowerCase()));
        return {
          title: 'Mail', count: cs[1].count,
          sticky: search('Mail durchsuchen', st.q, st.searching) + chips(cs, st.chip),
          results: () => {
            const l = M.filter(match);
            if (!l.length) return noHits(st, 'Keine Mail');
            const g = new Map(); l.forEach(m => { const k = days(m.day) >= -1 ? dayLabel(m.day) : 'Früher'; if (!g.has(k)) g.set(k, []); g.get(k).push(m); });
            return `<div class="cs-listmeta" role="status">${l.length} ${l.length === 1 ? 'Mail' : 'Mails'}</div>` + [...g].map(([k, ms_]) => `<h2 class="cs-dayhead"><span>${k}</span></h2>${group(ms_.map(mailRow))}`).join('');
          },
        };
      },
    },
    cook: {
      home() {
        const week = D.cook.recipes.filter(r => r.week);
        const open = D.cook.shopping.filter(s => !S.shop.has(s.id)).length;
        const plan = ['Mo.', 'Di.', 'Mi.', 'Do.'];
        return {
          title: 'Woche', wide: true,
          html: `${section('Diese Woche', sideText(`${week.length} Gerichte`))}
            <ul class="cs-cards" role="list">${week.map((r, i) => recipeCard(r).replace('<span class="cs-card__title">', `<span class="cs-card__day">${plan[i]}</span><span class="cs-card__title">`)).join('')}</ul>
            ${section('Einkauf')}${group([row({ key: 'shop', tab: 'shop', lead: ownChip('cart', 2), title: `${open} Dinge offen`, sub: '<span>Für 4 Gerichte, 3 Gänge im Laden</span>', cls: 'cs-row--double' })])}
            ${section('Vorschläge')}<ul class="cs-cards" role="list">${D.cook.recipes.filter(r => !r.week).slice(0, 2).map(recipeCard).join('')}</ul>`,
        };
      },
      list() {
        const st = filt('list');
        const tags = [['schnell', 'Schnell'], ['veggie', 'Veggie'], ['suppe', 'Suppe'], ['pasta', 'Pasta'], ['backen', 'Backen']];
        const R = D.cook.recipes;
        const cs = [{ id: 'all', label: 'Alle', count: R.length }, ...tags.map(([id, label]) => ({ id, label, count: R.filter(r => r.tags.includes(id)).length }))];
        const match = r => (st.chip === 'all' || r.tags.includes(st.chip)) && (!st.q.trim() || r.title.toLowerCase().includes(st.q.trim().toLowerCase()));
        return {
          title: 'Rezepte', count: R.length, wide: true,
          sticky: search('Rezepte durchsuchen', st.q, st.searching) + chips(cs, st.chip),
          results: () => { const l = R.filter(match); return l.length ? `<div class="cs-listmeta" role="status">${l.length} Rezepte</div><ul class="cs-cards" role="list">${l.map(recipeCard).join('')}</ul>` : noHits(st, 'Kein Rezept'); },
        };
      },
      shop() {
        const L = D.cook.shopping;
        const aisles = [...new Set(L.map(s => s.aisle))];
        const open = L.filter(s => !S.shop.has(s.id)).length;
        return {
          title: 'Einkauf', count: open,
          html: `<div class="cs-listmeta" role="status">${open} von ${L.length} offen</div>` + aisles.map(a => section(a) + group(L.filter(s => s.aisle === a).map(s => row({ key: `shop:${s.id}`, action: 'shop', id: s.id, attrs: `role="checkbox" aria-checked="${S.shop.has(s.id)}"`, lead: `<span class="cs-check">${I('check')}</span>`, title: esc(s.name), meta: s.qty, cls: 'cs-row--check' })))).join('')
            + `<div class="cs-after">${btn('Erledigte entfernen', { kind: 'quiet', action: 'toast', id: 'Erledigte entfernt', compact: true })}</div>`,
        };
      },
    },
    read: {
      home() {
        const A = D.read.articles;
        const lead = A[0];
        const rest = A.slice(1, 6);
        const g = new Map(); rest.forEach(a => { const k = dayLabel(a.day); if (!g.has(k)) g.set(k, []); g.get(k).push(a); });
        return {
          title: 'Neu', count: A.filter(a => a.unread && !S.read.has(a.id)).length,
          html: `<a class="cs-card cs-card--lead" href="${hrefFor(`article:${lead.id}`)}" data-push="article:${lead.id}" data-fk="article:${lead.id}:lead"><span class="cs-cover cs-cover--169">${Art.article(lead.scene, lead.id)}</span><span class="cs-card__meta">${mark(lead.src, 'cs-mark--xs')}${esc(D.read.sources[lead.src].name)} · ${lead.min}${NB}Min.</span><span class="cs-card__title">${dot()}${esc(lead.title)}</span></a>`
            + [...g].map(([k, l]) => section(k) + group(l.map(articleRow), 'cs-group--media')).join(''),
        };
      },
      list() {
        const st = filt('list');
        const A = D.read.articles;
        const tags = [['stadt', 'Stadt'], ['wissenschaft', 'Wissenschaft'], ['technik', 'Technik'], ['reisen', 'Reisen'], ['lang', 'Lang']];
        const cs = [{ id: 'all', label: 'Alle', count: A.length }, { id: 'unread', label: 'Ungelesen', count: A.filter(a => a.unread && !S.read.has(a.id)).length }, ...tags.map(([id, label]) => ({ id, label, count: A.filter(a => a.tags.includes(id)).length }))];
        const match = a => (st.chip === 'all' || (st.chip === 'unread' ? a.unread && !S.read.has(a.id) : a.tags.includes(st.chip))) && (!st.q.trim() || a.title.toLowerCase().includes(st.q.trim().toLowerCase()));
        return {
          title: 'Artikel', count: A.length,
          sticky: search('Artikel durchsuchen', st.q, st.searching) + chips(cs, st.chip),
          results: () => { const l = A.filter(match); return l.length ? `<div class="cs-listmeta" role="status">${l.length} Artikel</div>${group(l.map(articleRow), 'cs-group--media')}` : noHits(st, 'Kein Artikel'); },
        };
      },
      sources() {
        const src = Object.entries(D.read.sources);
        return {
          title: 'Quellen', count: src.length,
          html: section('Abonniert', sideText(`${src.length} Quellen`)) + group(src.map(([id, s]) => {
            const n = D.read.articles.filter(a => a.src === id && a.unread && !S.read.has(a.id)).length;
            return row({ key: `source:${id}`, push: `source:${id}`, lead: mark(id), title: s.name, value: n ? `${n}` : '', meta: n ? 'ungelesen' : '', sub: `<span>${D.read.articles.filter(a => a.src === id).length} Artikel</span>`, cls: 'cs-row--double' });
          })),
        };
      },
    },
  };

  /* --------- Detailseiten --------- */
  function routeModel(route) {
    const [k, id] = route.split(':');
    return DETAILS[k](id);
  }
  const prose = paras => `<div class="cs-prose">${paras.map(p => `<p>${p}</p>`).join('')}</div>`;
  const DETAILS = {
    booking(id) {
      const b = D.finance.bookings.find(x => String(x.id) === id);
      const c = catOf(b);
      const checked = S.checked.has(b.id);
      const st = checked ? status('Geprüft', 'positive', 'checkCircle') : b.isNew ? status('Neu', 'accent') : status('Ungeprüft', 'muted');
      return {
        title: b.who, bar: 'Buchung', h1: 'hero',
        html: `<div class="cs-hero">${ichip(c.icon, c.data, 'cs-ichip--lg')}<h1 class="cs-hero__title" tabindex="-1">${esc(b.who)}</h1><p class="cs-hero__amount ${b.amount > 0 ? 'cs-tone-positive' : ''}">${n2(b.amount, true)}${EUR}</p><p class="cs-hero__sub">${dayLabel(b.day)} · ${acc(b.acc).name}</p>${st}</div>
          ${kv([
            { k: 'Kategorie', action: 'cat-sheet', id: String(b.id), lead: `<i class="cs-kv__swatch" style="--c:var(--cs-color-data-${c.data})" aria-hidden="true"></i>`, v: c.name },
            { k: 'Konto', v: `${acc(b.acc).name}`, lead: mark(acc(b.acc).mark, 'cs-mark--xs') },
            { k: 'Zweck', v: esc(b.purpose) },
            b.receipt ? { k: 'Beleg', push: `receipt:${b.id}`, v: 'Kassenbon, 1 Seite' } : { k: 'Beleg', action: 'toast', id: 'Beleg hinzufügen: im Entwurf nicht ausgebaut', v: '<span class="cs-muted">Hinzufügen</span>' },
          ])}
          <div class="cs-after">${btn('Ausblenden', { kind: 'quiet cs-btn--muted', action: 'hide', id: String(b.id), icon: 'eyeOff' })}</div>`,
        footer: checked ? btn('Prüfung zurücknehmen', { kind: 'secondary', action: 'check', id: String(b.id), block: true }) : btn('Als geprüft markieren', { kind: 'ink', action: 'check', id: String(b.id), block: true, icon: 'check' }),
      };
    },
    cat(id) {
      const b = D.finance.bookings.find(x => String(x.id) === id);
      const cur = S.cats[b.id] || b.cat;
      return {
        title: 'Kategorie', h1: 'bar',
        html: section(`Für ${esc(b.who)}`) + group(Object.entries(D.finance.cats).map(([k, c]) => row({ key: `pick:${k}`, action: 'pick-cat', id: `${b.id}:${k}`, attrs: `aria-pressed="${k === cur}"`, lead: ichip(c.icon, c.data), title: c.name, trail: k === cur ? I('check', 'cs-i cs-tone-accent cs-i--check') : '<span></span>' }))),
      };
    },
    receipt(id) {
      const b = D.finance.bookings.find(x => String(x.id) === id);
      const d = { from: 'brandt', amount: b.amount, pages: 1 };
      return {
        title: 'Kassenbon', bar: 'Kassenbon', h1: 'hero',
        html: `<div class="cs-hero cs-hero--doc">${thumb(d, 'cs-thumb--lg')}<h1 class="cs-hero__title" tabindex="-1">Kassenbon ${esc(b.who)}</h1><p class="cs-hero__sub">${dayLabel(b.day)} · 1 Seite</p></div>
          ${kv([{ k: 'Betrag', v: `${n2(b.amount, true)}${NB}€`, num: true }, { k: 'Erkannt', v: 'Datum, Betrag, Händler' }, { k: 'Ablage', push: null, action: 'toast', id: 'Paper öffnet den Beleg', v: 'In Paper öffnen' }])}`,
      };
    },
    account(id) {
      const a = acc(id);
      const list = bookings().filter(b => b.acc === id);
      const g = new Map(); list.forEach(b => { if (!g.has(b.day)) g.set(b.day, []); g.get(b.day).push(b); });
      return {
        title: a.name, bar: a.name, h1: 'hero',
        html: `<div class="cs-hero">${mark(a.mark, 'cs-mark--lg')}<h1 class="cs-hero__title" tabindex="-1">${a.name}</h1><p class="cs-hero__amount">${n2(a.balance)}${EUR}</p><p class="cs-hero__sub">${esc(a.bank)}${a.sub ? ' · ' + esc(a.sub).replace(' %', NB + '%') : ''}</p></div>`
          + (list.length ? [...g].map(([d, bs]) => `<h2 class="cs-dayhead"><span>${dayLabel(d)}</span><span class="cs-dayhead__sum">${n2(sum(bs, b => b.amount), true)}</span></h2>${group(bs.map(b => bookingRow(b, `booking:${b.id}:acc`)))}`).join('') : empty('inbox', 'Noch keine Buchungen auf diesem Konto.')),
      };
    },
    goal(id) {
      const g = D.finance.goals.find(x => x.id === id);
      const p = Math.round(g.have / g.want * 100);
      const months = Math.ceil((g.want - g.have) / g.rate);
      const end = new Date(Date.UTC(2026, 11 + months, 1));
      return {
        title: g.name, bar: 'Ziel', h1: 'hero',
        html: `<div class="cs-hero">${ownChip(g.icon, g.data, 'cs-ichip--lg')}<h1 class="cs-hero__title" tabindex="-1">${g.name}</h1><p class="cs-hero__amount">${n0(g.have)}${EUR}</p><p class="cs-hero__sub">von ${n0(g.want)}${NB}€ · ${p}${NB}%</p>
            <span class="cs-progressbar cs-progressbar--hero" role="progressbar" aria-label="Fortschritt ${g.name}" aria-valuenow="${p}" aria-valuemin="0" aria-valuemax="100" style="--c:var(--cs-color-data-${g.data})"><span style="width:${p}%"></span></span></div>
          ${kv([{ k: 'Monatlich', v: `${n2(g.rate)}${NB}€`, num: true }, { k: 'Noch offen', v: `${n2(g.want - g.have)}${NB}€`, num: true }, { k: 'Erreicht', v: `${MONL[end.getUTCMonth()]} ${end.getUTCFullYear()}` }, { k: 'Konto', v: 'Tagesgeld', lead: mark('kranich', 'cs-mark--xs') }])}`,
        footer: btn('Einzahlung erfassen', { kind: 'ink', action: 'toast', id: 'Einzahlung: im Entwurf nicht ausgebaut', block: true, icon: 'plus' }),
      };
    },
    doc(id) {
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
            d.amount != null ? { k: 'Betrag', v: `${n2(d.amount, true)}${NB}€`, num: true } : null,
            d.due ? { k: 'Fällig', v: short(d.due) } : null,
            { k: 'Ordner', push: `folder:${d.id}`, v: esc(folderOf(d)) },
          ])}
          <ul class="cs-group cs-danger-zone" role="list"><li><button class="cs-row cs-row--nolead cs-row--danger" type="button" data-action="doc-delete" data-id="${d.id}" data-fk="btn:doc-delete">${I('trash')}<span>Dokument löschen</span></button></li></ul>`,
        footer: isNewDoc(d) ? btn(`Ablegen in ${esc(fileTarget(d).split(' › ').pop())}`, { kind: 'primary', action: 'file-doc', id: d.id, block: true, icon: 'folder', fk: 'btn:file-doc' }) : canPay ? (paid ? btn('Zahlung zurücknehmen', { kind: 'secondary', action: 'paid', id: d.id, block: true }) : btn('Als bezahlt markieren', { kind: 'ink', action: 'paid', id: d.id, block: true, icon: 'check' }))
          : btn('Teilen', { kind: 'primary', action: 'toast', id: 'Teilen: im Entwurf nicht ausgebaut', block: true, icon: 'share' }),
      };
    },
    kind(id) {
      const l = docs().filter(d => d.kind === id);
      return { title: id, count: l.length, h1: 'bar', html: `<div class="cs-listmeta">${l.length} Dokumente</div>${group(l.map(d => docRow(d)))}` };
    },
    mail(id) {
      const m = D.omni.mails.find(x => x.id === id);
      const docFor = { m2: 'p1', m5: 'p2' }[m.id];
      return {
        title: m.subject, bar: 'Mail', h1: 'hero',
        html: `<div class="cs-msghead"><h1 class="cs-hero__title" tabindex="-1">${esc(m.subject)}</h1>
            <div class="cs-msghead__from">${m.mark ? mark(m.mark) : initials(m.initials)}<span class="cs-msghead__who"><b>${esc(m.from)}</b><span>an ${D.person.name.split(' ')[0]} · ${m.time}</span></span></div></div>
          ${prose([esc(m.snippet.replace(' …', '.')), 'Wir freuen uns über eine kurze Rückmeldung bis Mittwoch. Bei Fragen erreichen Sie uns wie gewohnt per Mail oder telefonisch zu den Bürozeiten.', 'Freundliche Grüße'])}
          ${m.attachment ? section('Anhang') + group([docFor ? row({ key: `att:${docFor}`, push: `doc:${docFor}`, lead: thumb(docById(docFor)), title: `${esc(docById(docFor).title)}.pdf`, wrap: true, sub: `<span>PDF · ${docById(docFor).pages} Seiten</span>`, cls: 'cs-row--thumb' }) : row({ key: 'att:fotos', action: 'toast', id: '12 Fotos: im Entwurf nicht ausgebaut', lead: ichip('file', 6), title: '12 Fotos', sub: '<span>JPG · 18 MB</span>', cls: 'cs-row--double', trail: chev() })]) : ''}
          ${S.sent.has(m.id) ? `<p class="cs-sentnote">${I('send', 'cs-i')}Antwort gesendet</p>` : ''}
          <div class="cs-after">${btn('Als Aufgabe übernehmen', { kind: 'quiet', action: 'mail-task', id: m.id, icon: 'listChecks', compact: true })}</div>`,
        footer: btn('Antworten', { kind: 'primary', action: 'toast', id: 'Antwort: im Entwurf nicht ausgebaut', block: true, icon: 'reply' }),
      };
    },
    recipe(id) {
      const r = D.cook.recipes.find(x => x.id === id);
      const ing = D.cook.ingredients[r.id] || D.cook.ingredients.default;
      return {
        title: r.title, bar: 'Rezept', h1: 'hero',
        html: `<div class="cs-hero cs-hero--media"><span class="cs-cover cs-cover--43">${Art.food(r.art, r.id)}</span><h1 class="cs-hero__title" tabindex="-1">${esc(r.title)}</h1><p class="cs-hero__sub">${I('timer')}<span>${r.min}${NB}Min. · ${r.kcal}${NB}kcal · ${r.portions} Portionen</span></p></div>
          ${section('Zutaten', sideText(`${ing.length}`))}${group(ing.map((x, i) => { const [qty, ...rest] = x.match(/^([\d\s]+(?:g|EL|Zehen|Bund)?)\s(.*)$/)?.slice(1) || ['', x]; return row({ key: `ing:${i}`, title: esc(rest.join(' ') || x), value: esc(qty.trim()), tone: 'cs-muted', liCls: 'cs-li--flush' }); }))}
          ${section('Zubereitung')}<ol class="cs-steps">${['Ofen auf 200 Grad vorheizen. Gemüse waschen und vorbereiten.', 'Alles mit Öl, Salz und Pfeffer mischen und 15 Minuten garen.', 'Mit den übrigen Zutaten vermengen, abschmecken und sofort servieren.'].map(s => `<li>${s}</li>`).join('')}</ol>`,
        footer: btn('Zutaten auf die Einkaufsliste', { kind: 'primary', action: 'busy-toast', id: `${ing.length} Zutaten auf der Einkaufsliste`, block: true, icon: 'cart' }),
      };
    },
    article(id) {
      const a = D.read.articles.find(x => x.id === id);
      const read = S.read.has(a.id) || !a.unread;
      return {
        title: a.title, bar: 'Artikel', h1: 'hero',
        html: `<div class="cs-hero cs-hero--media"><span class="cs-cover cs-cover--169">${Art.article(a.scene, a.id)}</span><h1 class="cs-hero__title" tabindex="-1">${esc(a.title)}</h1><p class="cs-hero__sub">${mark(a.src, 'cs-mark--xs')}<span>${esc(D.read.sources[a.src].name)} · ${dayLabel(a.day)} · ${a.min}${NB}Min.</span></p></div>
          ${prose(['Seit dem Frühjahr wird geplant, gemessen und verhandelt. Was zunächst nach einer kleinen Änderung aussah, betrifft am Ende mehr Menschen als gedacht.', 'Die Beteiligten sind sich in einem Punkt einig: Es braucht Zeit, und es braucht eine Lösung, die auch in zehn Jahren noch trägt. Über den Weg dahin wird weiter gestritten.', 'Bis zum Sommer soll ein Entwurf vorliegen. Dann haben alle Interessierten vier Wochen Zeit, Einwände und Vorschläge einzureichen.'])}
          <div class="cs-after">${btn('Quelle öffnen', { kind: 'quiet', action: 'toast', id: 'Quelle: im Entwurf nicht ausgebaut', icon: 'arrowUpRight', compact: true })}</div>`,
        footer: read ? btn('Als ungelesen markieren', { kind: 'secondary', action: 'read', id: a.id, block: true }) : btn('Als gelesen markieren', { kind: 'primary', action: 'read', id: a.id, block: true, icon: 'check' }),
      };
    },
    source(id) {
      const l = D.read.articles.filter(a => a.src === id);
      return { title: D.read.sources[id].name, bar: 'Quelle', h1: 'bar', html: `<div class="cs-listmeta">${l.length} Artikel</div>${group(l.map(articleRow), 'cs-group--media')}` };
    },
    suggest(app) {
      const cfg = SUGGEST[app];
      const items = suggestList(app);
      const easy = items.filter(o => !o.consequential);
      const head = items.length ? section(`${items.length} ${items.length === 1 ? 'Vorschlag' : 'Vorschläge'}`) : '';
      return {
        title: 'Vorschläge', h1: 'bar',
        /* Eine einzige Hauptaktion pro Ansicht: unten über der Tab-Leiste */
        footer: easy.length > 1 ? `${easy.length < items.length ? `<p class="cs-footer__hint">${I('alert', 'cs-i')}${items.length - easy.length === 1 ? '1 Vorschlag braucht' : `${items.length - easy.length} Vorschläge brauchen`} deine Prüfung</p>` : ''}${btn(`${easy.length} sichere übernehmen`, { kind: 'ink', action: 'sg-all', block: true, fk: 'btn:sg-all' })}` : '',
        html: items.length
          ? `<p class="cs-intro">${I('sparkles', 'cs-i')}<span>${cfg.intro}</span></p>${head}<ul class="cs-group cs-group--suggest" role="list">${items.map(suggestCard).join('')}</ul>${easy.length < items.length ? `<p class="cs-footnote">Zahlungen und Mails bestätigst du einzeln.</p>` : ''}`
          : `<div class="cs-empty" role="status">${I('checkCircle')}<p class="cs-empty__title">Alles erledigt</p><p>Neue Vorschläge erscheinen hier, sobald etwas Neues eintrifft.</p></div>`,
      };
    },
    day() {
      const H0 = 7, H1 = 22, now = '10:12';
      const t = x => { const [h, m] = x.split(':').map(Number); return h + m / 60 - H0; };
      const ev = D.omni.events;
      /* Stundenmarke neben der Jetzt-Linie ausblenden, sonst überdecken sich 10:00 und 10:12 */
      const hours = Array.from({ length: H1 - H0 + 1 }, (_, i) => `<span class="cs-agenda__hour" style="--s:${i}">${Math.abs(i - t(now)) < 0.4 ? '' : `<span>${String(H0 + i).padStart(2, '0')}:00</span>`}</span>`).join('');
      return {
        title: 'Samstag, 5. Dez.', bar: 'Kalender', h1: 'bar',
        html: `${section('Ganztägig')}${group(ev.filter(e => e.allDay).map(e => row({ key: `event:${e.id}`, lead: ichip('calendar', e.data), title: esc(e.title), sub: `<span>${e.cal}</span>`, cls: 'cs-row--double' })))}
          ${section('Tagesablauf', sideText(`${ev.filter(e => !e.allDay).length} Termine`))}
          <div class="cs-agenda" style="--hours:${H1 - H0}">
            <div class="cs-agenda__grid" aria-hidden="true">${hours}<span class="cs-agenda__now" style="--s:${t(now)}"><span>${now}</span></span></div>
            <ol class="cs-agenda__events" role="list">${ev.filter(e => !e.allDay).map(e => `<li class="cs-agenda__ev" style="--s:${t(e.from)};--d:${t(e.to) - t(e.from)};--c:var(--cs-color-data-${e.data})"><span class="cs-agenda__title">${esc(e.title)}</span><span class="cs-agenda__meta"><span class="cs-num">${e.from}–${e.to}</span>${sr(' Uhr')} · ${esc(e.place)}</span></li>`).join('')}</ol>
          </div>`,
      };
    },
    folder(id) {
      const d = docById(id);
      const cur = folderOf(d);
      return {
        title: 'Ordner', h1: 'bar',
        html: section(`Für ${esc(d.title)}`) + group(FOLDERS.map(f => row({ key: `pickf:${f}`, action: 'pick-folder', id: `${d.id}|${f}`, attrs: `aria-pressed="${f === cur}"`, lead: ownChip('folder', f.startsWith('Vers') ? 1 : f.startsWith('Lohn') ? 8 : f.startsWith('Steu') ? 7 : 6), title: esc(f), trail: f === cur ? I('check', 'cs-i cs-tone-accent cs-i--check') : '<span></span>' }))),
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
    const actions = depth === 0 && !large ? model.actions || '' : '';
    const largeRow = large ? `<div class="cs-largetitle">${logo}<h1 id="${pid}-h" tabindex="-1">${esc(model.title)}${count}</h1><div class="cs-topbar__actions">${model.actions || ''}</div></div>` : '';
    let html = model.html || '';
    if (model.h1 === 'hero') html = html.replace('class="cs-hero__title" tabindex="-1"', `class="cs-hero__title" id="${pid}-h" tabindex="-1"`);
    if (model.results) html += `<div class="cs-results" data-results>${model.results()}</div>`;
    sec.innerHTML = `<header class="cs-topbar"${large ? ' inert' : ''}><div class="cs-topbar__inner">${back}${bar}<div class="cs-topbar__actions">${actions}</div></div><div class="cs-progress" hidden><i></i></div></header>
      <div class="cs-scroll" data-scroll>${largeRow}${model.sticky ? `<div class="cs-sticky">${model.sticky}</div>` : ''}<div class="cs-content${model.wide ? ' cs-content--wide' : ''}">${html}</div></div>
      ${model.footer ? `<div class="cs-footer">${model.footer}</div>` : ''}`;
    models.set(sec, model);
    return sec;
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
  function fadeChips(c) {
    const set = () => {
      c.style.setProperty('--cs-fade-start', c.scrollLeft > 2 ? '24px' : '0px');
      c.style.setProperty('--cs-fade-end', c.scrollLeft + c.clientWidth >= c.scrollWidth - 2 ? '0px' : '24px');
    };
    c.addEventListener('scroll', set, { passive: true });
    set();
  }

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
    buildTab({ fade: true });
    updateTabbar();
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
  function tabbarHtml() {
    const tabs = TABS[S.app];
    return `<nav class="cs-tabbar" aria-label="Hauptnavigation">${tabs.map(t => {
      const b = t.badge ? t.badge() : 0;
      return `<a class="cs-tab" href="${hrefFor(null, t.id)}" data-tab="${t.id}" data-fk="tab:${t.id}"${t.id === S.tab ? ' aria-current="page"' : ''}><span class="cs-tab__icon">${I(t.icon)}${b ? `<span class="cs-badge" aria-hidden="true">${b}</span>` : ''}</span><span class="cs-tab__label">${t.label}${b ? sr(`, ${b} neu`) : ''}</span></a>`;
    }).join('')}<button class="cs-tab" type="button" data-action="more" aria-haspopup="dialog" aria-expanded="false" aria-controls="cs-sheet" data-fk="tab:more"><span class="cs-tab__icon">${I('ellipsis')}</span><span class="cs-tab__label">Mehr</span></button></nav>`;
  }
  function sidenavHtml() {
    const a = appObj();
    return `<nav class="cs-sidenav" aria-label="Hauptnavigation"><div class="cs-sidenav__brand"><span class="cs-logo" aria-hidden="true"><svg viewBox="0 0 24 24">${a.glyph}</svg></span>${a.name}</div>
      ${TABS[S.app].map(t => { const b = t.badge ? t.badge() : 0; return `<a class="cs-sidenav__item" href="${hrefFor(null, t.id)}" data-tab="${t.id}" data-fk="side:${t.id}"${t.id === S.tab ? ' aria-current="page"' : ''}>${I(t.icon)}<span>${t.label}</span>${b ? `<span class="cs-sidenav__count">${b}${sr(' neu')}</span>` : ''}</a>`; }).join('')}
      <div class="cs-sidenav__head" aria-hidden="true">Mehr</div>
      ${MORE[S.app].map(m => `<button class="cs-sidenav__item" type="button" data-action="toast" data-id="${m.label}: im Entwurf nicht ausgebaut" data-fk="side:${m.label}"><span class="cs-ichip cs-ichip--sm" style="${dataVars(m.data)}">${I(m.icon)}</span><span>${m.label}</span></button>`).join('')}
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
      : `${seg('Richtung', dirs)}<div class="cs-protoswitch__links"><a class="cs-protoswitch__link" href="../index.html" data-fk="proto:back">${I('chevL')}<span>Zurück zum Vergleich</span></a>${fs}</div>`;
    const farben = FARBEN.map(f => `<button type="button" data-action="proto-farbe" data-id="${f.id}" data-farbe="${f.id}" aria-pressed="${f.id === FARBE}" data-fk="proto:farbe:${f.id}">${f.label}</button>`).join('');
    return `<div class="cs-protoswitch${side ? ' cs-protoswitch--side' : ''}">${seg('App', apps)}${seg('Farbe', farben)}${seg('Marke', brands)}${out}</div>`;
  }
  function protoChrome() {
    /* Statusleiste in Leistenfarbe; meta, Manifest und html-Hintergrund tragen denselben Wert */
    const bg = getComputedStyle(appEl).getPropertyValue('--cs-topbar-bg').trim() || getComputedStyle(appEl).getPropertyValue('--cs-neutral-page').trim();
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', bg);
    document.documentElement.style.background = bg;
  }
  function sheetHtml() {
    return `<div class="cs-sheet-layer" data-kind="more" hidden><div class="cs-scrim" data-action="sheet-close"></div><div class="cs-sheet__snap" aria-hidden="true"></div>
      <div class="cs-sheet" id="cs-sheet" role="dialog" aria-modal="true" aria-labelledby="cs-sheet-title" tabindex="-1">
        <div class="cs-sheet__grab" aria-hidden="true"><span></span></div>
        <div class="cs-sheet__head"><h2 id="cs-sheet-title" tabindex="-1">Mehr</h2>${platformMark()}<button class="cs-icon-button" type="button" data-action="sheet-close" aria-label="Schließen" data-fk="btn:sheetclose">${I('x')}</button></div>
        <div class="cs-sheet__body">
          <ul class="cs-tiles" role="list">${MORE[S.app].map(m => `<li><button class="cs-tile" type="button" data-action="tile" data-id="${m.label}" data-fk="tile:${m.label}"><span class="cs-ichip cs-ichip--tile" style="${dataVars(m.data)}">${I(m.icon)}</span><span class="cs-tile__label">${m.label}</span></button></li>`).join('')}</ul>
          ${group([
            row({ key: 'more:profil', action: 'sheet-profile', lead: `<span class="cs-avatar" aria-hidden="true">${D.person.initials}</span>`, title: D.person.name, sub: `<span>${D.person.mail}</span>`, cls: 'cs-row--double', trail: chev() }),
            row({ key: 'more:settings', action: 'tile', id: 'Einstellungen', lead: ichip('sliders', 8), title: 'Einstellungen', trail: chev() }),
            row({ key: 'more:help', action: 'tile', id: 'Hilfe', lead: ichip('help', 8), title: 'Hilfe und Feedback', trail: chev() }),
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
    const tb = appEl.querySelector('.cs-tabbar');
    if (tb) { const n = document.createElement('div'); n.innerHTML = tabbarHtml(); const nt = n.firstElementChild; const f = document.activeElement?.getAttribute('data-fk'); tb.replaceWith(nt); if (f && f.startsWith('tab:')) appEl.querySelector(`[data-fk="${f}"]`)?.focus({ preventScroll: true }); }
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
      requestAnimationFrame(() => { L.classList.add('is-open'); L.scrollTo({ top: SH.snap, behavior: RM.matches ? 'auto' : 'smooth' }); });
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
      requestAnimationFrame(() => { L.classList.add('is-open'); setSheetY(SH.med); });
    }
    (sh.querySelector('#cs-sheet-title') || sh).focus({ preventScroll: true });
  }
  function moreVisible(sh) {
    const t = sh.querySelector('.cs-tiles > li');
    return t ? Math.round(t.getBoundingClientRect().bottom - sh.getBoundingClientRect().top + 16) : Math.round(innerHeight * 0.5);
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
      const t = appEl.querySelector('[data-action="more"]');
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
    else if (v > 0.5) target = SH.y < SH.med - 10 ? SH.med : SH.H;
    else if (v < -0.5) target = 0;
    else target = [0, SH.med, SH.H].reduce((a, b) => Math.abs(b - SH.y) < Math.abs(a - SH.y) ? b : a);
    if (target === SH.H) return closeSheet();
    setSheetY(target);
  }
  function sheetDrag(startY) {
    const sh = sheetEl(), L = layer();
    const y0 = SH.y; const samples = [];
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
  const MENUS = {
    task: id => {
      const t = tasks().find(x => x.id === id); if (!t) return null;
      const on = S.done.has(id);
      return { label: t.title, groups: [
        [{ label: on ? 'Wieder öffnen' : 'Erledigt', icon: on ? 'undo' : 'checkCircle', run: () => toggleTask(id) },
          { label: 'Auf morgen', icon: 'sunrise', run: (key) => taskLater(id, key) }],
        [{ label: 'Löschen', icon: 'trash', danger: true, run: (key) => removeRow(key, () => S.taskGone.add(id), () => S.taskGone.delete(id), 'Aufgabe gelöscht') }],
      ] };
    },
    booking: id => {
      const b = D.finance.bookings.find(x => String(x.id) === id); if (!b) return null;
      const ck = S.checked.has(b.id);
      return { label: b.who, groups: [
        [{ label: ck ? 'Prüfung zurücknehmen' : 'Als geprüft markieren', icon: ck ? 'undo' : 'checkCircle', run: () => menuCheck(b) },
          { label: 'Kategorie ändern', icon: 'tag', run: () => go(`cat:${b.id}`) }],
        [{ label: 'Ausblenden', icon: 'eyeOff', run: (key) => removeRow(key, () => S.hidden.add(b.id), () => S.hidden.delete(b.id), 'Buchung ausgeblendet') }],
      ] };
    },
    doc: id => {
      const d = docById(id); if (!d) return null;
      const g1 = [{ label: 'In Ordner legen', icon: 'folder', run: () => go(`folder:${d.id}`) }];
      if (d.amount < 0 && d.due && !S.paid.has(d.id)) g1.unshift({ label: 'Als bezahlt markieren', icon: 'checkCircle', run: () => { S.paid.add(d.id); refreshTop(); toast('Als bezahlt markiert', { action: 'Widerrufen', onAction: () => { S.paid.delete(d.id); refreshTop(); } }); } });
      return { label: d.title, groups: [g1, [{ label: 'Löschen', icon: 'trash', danger: true, run: (key) => removeRow(key, () => S.gone.add(d.id), () => S.gone.delete(d.id), 'Dokument gelöscht') }]] };
    },
    mail: id => {
      const m = D.omni.mails.find(x => x.id === id); if (!m) return null;
      const unread = m.unread && !S.read.has(m.id);
      return { label: m.subject, groups: [
        [{ label: unread ? 'Als gelesen markieren' : 'Als ungelesen markieren', icon: unread ? 'mailOpen' : 'mail', run: () => { if (unread) S.read.add(m.id); else { S.read.delete(m.id); m.unread = true; } refreshTop(); updateTabbar(); } },
          { label: 'Als Aufgabe übernehmen', icon: 'listChecks', run: () => mailToTask(m) }],
        [{ label: 'Archivieren', icon: 'archive', run: (key) => removeRow(key, () => S.gone.add(m.id), () => S.gone.delete(m.id), 'Mail archiviert') },
          { label: 'Löschen', icon: 'trash', danger: true, run: (key) => removeRow(key, () => S.gone.add(m.id), () => S.gone.delete(m.id), 'Mail gelöscht') }],
      ] };
    },
  };
  const MN = { row: null, timer: 0, fired: false, items: [] };
  function openMenu(rowEl) {
    if (S.menuOpen || S.sheetOpen || S.busy) return;
    const [k, id] = rowEl.dataset.menu.split(':');
    const def = MENUS[k] && MENUS[k](id); if (!def) return;
    const L = appEl.querySelector('.cs-menu-layer'); if (!L) return;
    MN.row = rowEl; MN.key = rowEl.getAttribute('data-fk');
    const ar = appEl.getBoundingClientRect(), rr = rowEl.getBoundingClientRect();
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
      if (x < -W * 0.6) { li.style.setProperty('--sx', `${-W}px`); removeRow(`task:${id}`, () => S.taskGone.add(id), () => S.taskGone.delete(id), 'Aufgabe gelöscht'); SW.open = null; }
      else if (x < -REVEAL / 2) { li.classList.add('is-open'); li.style.setProperty('--sx', `${-REVEAL}px`); SW.open = li; }
      else { closeSwipe(li); if (x > 72) toggleTask(id); }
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
    'task-later': (b, id) => taskLater(id, `task:${id}`),
    'task-delete': (b, id) => removeRow(`task:${id}`, () => S.taskGone.add(id), () => S.taskGone.delete(id), 'Aufgabe gelöscht'),
    'file-doc': (b, id) => fileDoc(id),
    task: (b, id) => {
      const on = !S.done.has(id);
      on ? S.done.add(id) : S.done.delete(id);
      b.setAttribute('aria-checked', String(on));
      b.querySelector('.cs-row__meta')?.classList.toggle('cs-tone-negative', false);
      if (on) toast('Aufgabe erledigt', { action: 'Widerrufen', onAction: () => { S.done.delete(id); appEl.querySelectorAll(`[data-action="task"][data-id="${id}"]`).forEach(x => x.setAttribute('aria-checked', 'false')); } });
    },
    shop: (b, id) => {
      const on = !S.shop.has(id);
      on ? S.shop.add(id) : S.shop.delete(id);
      b.setAttribute('aria-checked', String(on));
      const meta = b.closest('.cs-page').querySelector('.cs-listmeta');
      if (meta) meta.textContent = `${D.cook.shopping.filter(s => !S.shop.has(s.id)).length} von ${D.cook.shopping.length} offen`;
      updateTabbar();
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
    paid: (b, id) => {
      const was = S.paid.has(id);
      setBusy(b, true);
      setTimeout(() => { was ? S.paid.delete(id) : S.paid.add(id); refreshPage(b.closest('.cs-page')); appEl.querySelector('.cs-page.is-top .cs-footer .cs-btn')?.focus({ preventScroll: true }); toast(was ? 'Zahlung zurückgenommen' : 'Als bezahlt markiert'); }, 600);
    },
    read: (b, id) => {
      const a = D.read.articles.find(x => x.id === id);
      const isRead = S.read.has(id) || !a.unread;
      if (isRead) { S.read.delete(id); a.unread = true; } else S.read.add(id);
      refreshPage(b.closest('.cs-page')); updateTabbar();
      appEl.querySelector('.cs-page.is-top .cs-footer .cs-btn')?.focus({ preventScroll: true });
      toast(isRead ? 'Als ungelesen markiert' : 'Als gelesen markiert');
    },
    'busy-toast': (b, id) => { setBusy(b, true); setTimeout(() => { setBusy(b, false); toast(id); }, 700); },
    'cat-sheet': (b, id) => {
      const bk = D.finance.bookings.find(x => String(x.id) === id);
      const cur = S.cats[bk.id] || bk.cat;
      listSheet('Kategorie', `<p class="cs-sheet__lead">${esc(bk.who)} · ${n2(bk.amount, true)}${NB}€</p>` + group(Object.entries(D.finance.cats).filter(([k]) => k !== 'offen').map(([k, c]) => row({ key: `pick:${k}`, action: 'pick-cat', id: `${bk.id}:${k}`, attrs: `aria-pressed="${k === cur}"`, lead: ichip(c.icon, c.data), title: c.name, trail: k === cur ? I('check', 'cs-i cs-tone-accent cs-i--check') : '<span></span>' }))), b);
    },
    'pick-cat': (b, id) => {
      const [bid, k] = id.split(':');
      const before = S.cats[bid];
      S.cats[bid] = k;
      if (S.sheetOpen) {
        closeSheet(); refreshTop();
        toast(`Kategorie: ${D.finance.cats[k].name}`, { action: 'Widerrufen', onAction: () => { if (before) S.cats[bid] = before; else delete S.cats[bid]; refreshTop(); } });
        return;
      }
      back();
      toast(`Kategorie: ${D.finance.cats[k].name}`);
    },
    hide: (b, id) => { const n = Number(id); removeFromDetail(() => S.hidden.add(n), () => S.hidden.delete(n), 'Buchung ausgeblendet'); },
    'doc-delete': (b, id) => removeFromDetail(() => S.gone.add(id), () => S.gone.delete(id), 'Dokument gelöscht'),
    'mail-task': (b, id) => mailToTask(D.omni.mails.find(m => m.id === id)),
    'pick-folder': (b, id) => {
      const [did, f] = id.split('|');
      const prev = S.folders[did];
      S.folders[did] = f;
      const sg = D.paperSuggest.find(x => x.doc === did && x.kind === 'file');
      const had = sg && S.applied.has(sg.id);
      if (sg) S.applied.add(sg.id);
      back();
      toast(`Abgelegt in ${f}`, { action: 'Widerrufen', onAction: () => { if (prev) S.folders[did] = prev; else delete S.folders[did]; if (sg && !had) S.applied.delete(sg.id); refreshTop(); } });
    },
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
    refresh: b => {
      const sec = b.closest('.cs-page');
      const pr = sec.querySelector('.cs-progress'), c = sec.querySelector('.cs-content'), sc = sec.querySelector('[data-scroll]');
      if (b.getAttribute('aria-busy') === 'true') return;
      b.setAttribute('aria-busy', 'true'); pr.hidden = false; c.classList.add('is-stale'); sc.setAttribute('aria-busy', 'true');
      setTimeout(() => { b.removeAttribute('aria-busy'); pr.hidden = true; c.classList.remove('is-stale'); sc.removeAttribute('aria-busy'); toast('Konten aktualisiert'); }, 1400);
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
  const fileTarget = d => S.folders[d.id] || D.paperSuggest.find(x => x.doc === d.id && x.kind !== 'pay')?.to || ({ Versicherung: 'Versicherungen', Steuer: 'Steuern 2025', Lohn: 'Lohn 2026' })[d.kind] || 'Wohnung';
  /* Paper: Ablegen-Moment. Stempel auf dem Blatt, zurück, die Kachel verschwindet, der Rest rückt nach (FLIP) */
  function fileDoc(id) {
    const d = docById(id), target = fileTarget(d);
    const sec = topPage(), th = sec.querySelector('.cs-hero--doc .cs-thumb');
    if (S.busy || !th) return;
    th.insertAdjacentHTML('beforeend', `<span class="cs-stamp" aria-hidden="true"><b>Abgelegt</b><span>${esc(target.split(' › ').pop())}</span></span>`);
    th.getBoundingClientRect(); th.classList.add('is-stamped');
    sec.querySelector('.cs-footer .cs-btn')?.setAttribute('disabled', '');
    live(`Abgelegt in ${target}`);
    setTimeout(() => {
      const entry = stack().pop();
      if (S.navDepth > 0) { S.navDepth--; ignorePop = true; history.back(); } else history.replaceState(null, '', hashOf());
      S.lastHash = hashOf();
      animatePop(entry, false, (below) => {
        const leaving = [...below.querySelectorAll(`[data-push="doc:${id}"]`)].map(x => x.closest('li'));
        flip(below, () => { S.filed.add(id); S.folders[id] = target; refreshPage(below); updateTabbar(); if (!below.contains(document.activeElement)) below.querySelector('h1')?.focus({ preventScroll: true }); }, leaving);
      });
      toast(`Abgelegt in ${target}`, { icon: 'folder', action: 'Widerrufen', onAction: () => { S.filed.delete(id); delete S.folders[id]; refreshTop(); updateTabbar(); } });
    }, RM.matches ? 300 : 820);
  }
  function menuCheck(b) {
    const was = S.checked.has(b.id);
    was ? S.checked.delete(b.id) : S.checked.add(b.id);
    refreshTop(); updateTabbar();
    toast(was ? 'Prüfung zurückgenommen' : 'Als geprüft markiert', { action: 'Widerrufen', onAction: () => { was ? S.checked.add(b.id) : S.checked.delete(b.id); refreshTop(); updateTabbar(); } });
  }
  function mailToTask(m) {
    const id = `xm${m.id}`;
    if (S.extraTasks.some(t => t.id === id)) return toast('Aufgabe gibt es schon', { icon: 'info' });
    S.extraTasks.push({ id, title: m.subject, when: 'Diese Woche', due: 'Fr.', list: m.tags.includes('familie') ? 'Familie' : 'Haushalt', data: 6 });
    toast('Aufgabe angelegt', { action: 'Widerrufen', onAction: () => { S.extraTasks = S.extraTasks.filter(t => t.id !== id); } });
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
    const roleLine = (name, val, note) => `<div class="cs-tokline"><code>${name}</code><b><i style="background:${val}" aria-hidden="true"></i>${val} · ${note}</b></div>`;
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
        row({ key: 'k:r4', action: 'kit-noop', lead: thumb(D.docs[0]), title: esc(D.docs[0].title), wrap: true, sub: `${I('receipt')}<span>Brandt · 2.${NB}Dez.</span>`, value: n2(-214.3), meta: 'bis 8.' + NB + 'Dez.', metaTone: 'cs-tone-warning', cls: 'cs-row--thumb', trail: chev() }),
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
    return group(D.finance.bookings.slice(0, 3).map(b => { const c = catOf(b); return row({ key: `kl:${b.id}`, lead: ichip(c.icon, c.data), title: esc(b.who), sub: `<span>${c.name}</span>`, value: n2(b.amount, true), cls: 'cs-row--double' }); }));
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
      <h3>${a.name} · ${a.note}</h3><ul><li><span><span class="mk-sw" style="background:${r.bgAccent}"></span>Fläche ${r.bgAccent}, Schrift ${r.checks.onAccent.toFixed(1)}:1</span></li><li><span><span class="mk-sw" style="background:${r.textAccent}"></span>Text ${r.textAccent}, ${r.checks.text.toFixed(1)}:1</span></li>${r.nearNegative ? '<li>Nah am Negativ-Rot: Löschen nur als Quiet-Text</li>' : ''}</ul>
      <h3>Zum Ausprobieren</h3><ul><li>Zeile antippen, dann vom linken Rand nach rechts wischen</li><li>Mehr: Sheet ziehen, rastet unter der ersten Kachelreihe und ganz oben</li><li>Aktiven Tab erneut tippen: zur Wurzel, dann nach oben</li><li>Zeile gedrückt halten (oder Rechtsklick): Kontextmenü</li><li>Übersicht, Eingang, Heute: Vorschläge prüfen und übernehmen</li><li>Buchung: Geprüft, Ausblenden mit Widerrufen (Cmd/Strg+Z)</li><li>Übersicht: Aktualisieren zeigt den Ladezustand</li></ul>
      <h3>Regeln für alle Apps</h3><ul><li>Hauptaktion unten angedockt, über der Tab-Leiste, eine pro Seite</li><li>Geld bestätigen (Übernehmen, Bezahlen) in Tinte, nicht in der App-Farbe</li><li>Kopfaktionen getönt in der App-Farbe, nie als gefüllte Pille</li><li>Rot nur für Destruktives (Löschen); Ausblenden und Verwerfen grau</li><li>Löschen steht abgesetzt am Ende der Detailseite, nie neben der Hauptaktion</li><li>KI-Vorschläge: sichere gesammelt übernehmen, unsichere einzeln prüfen</li></ul>
      <h3>Farbe</h3><ul><li>zurückhaltend: App-Farbe nur in Logo, aktivem Tab, Hauptknopf und Punkten</li><li>ausgewogen (Standard): dazu Kennzahlen, Sektionsköpfe, Auswahl, Links, Kopfaktion, Fortschritt, KI-Symbol und app-eigene Symbole in der App-Palette, Vorschlags-Zeile leicht getönt, aktiver Tab als getönte Pille</li><li>kräftig: dazu Seite, Kopf- und Tab-Leiste im getönten App-Grund, Karten bleiben weiss; Kennzahl-Karte stärker getönt, Links und Chevrons in App-Farbe</li><li>Kategorien behalten immer ihre Datenfarben; nie Verläufe, Glas, dunkle Flächen oder farbige Kartenränder; getönte Gründe nur in kräftig</li></ul>`;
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
