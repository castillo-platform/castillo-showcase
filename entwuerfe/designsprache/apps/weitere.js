/* cs · Weitere Apps im Bausteine-Kit: Cook und Read (nicht Teil der drei Prototyp-Apps).
   Gleiche Schnittstelle wie apps/paper.js, finance.js, omni.js. */
(self.CsAppDefs ||= {}).cook = (cs) => {
  const { D, S, I, NB, esc, row, group, section, sideText, chips, search, noHits, btn, ownChip, hrefFor, filt, updateTabbar } = cs;
  function recipeCard(r) {
    return `<li><a class="cs-card" href="${hrefFor(`recipe:${r.id}`)}" data-push="recipe:${r.id}" data-fk="recipe:${r.id}"><span class="cs-cover cs-cover--43">${Art.food(r.art, r.id)}</span><span class="cs-card__title">${esc(r.title)}</span><span class="cs-card__meta">${I('timer')}${r.min}${NB}Min. · ${r.kcal}${NB}kcal</span></a></li>`;
  }
  const roots = {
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
      const cl = [{ id: 'all', label: 'Alle', count: R.length }, ...tags.map(([id, label]) => ({ id, label, count: R.filter(r => r.tags.includes(id)).length }))];
      const match = r => (st.chip === 'all' || r.tags.includes(st.chip)) && (!st.q.trim() || r.title.toLowerCase().includes(st.q.trim().toLowerCase()));
      return {
        title: 'Rezepte', count: R.length, wide: true,
        sticky: search('Rezepte durchsuchen', st.q, st.searching) + chips(cl, st.chip),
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
  };
  const details = {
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
  };
  const actions = {
    shop: (b, id) => {
      const on = !S.shop.has(id);
      on ? S.shop.add(id) : S.shop.delete(id);
      b.setAttribute('aria-checked', String(on));
      const meta = b.closest('.cs-page').querySelector('.cs-listmeta');
      if (meta) meta.textContent = `${D.cook.shopping.filter(s => !S.shop.has(s.id)).length} von ${D.cook.shopping.length} offen`;
      updateTabbar();
    },
  };
  return {
    tabs: [{ id: 'home', label: 'Woche', icon: 'calendar' }, { id: 'list', label: 'Rezepte', icon: 'chefHat' }, { id: 'shop', label: 'Einkauf', icon: 'cart', badge: () => D.cook.shopping.filter(s => !S.shop.has(s.id)).length }],
    more: D.cook.more,
    routes: { recipe: id => D.cook.recipes.some(x => x.id === id) },
    roots, details, actions, api: { recipeCard },
  };
};

(self.CsAppDefs ||= {}).read = (cs) => {
  const { D, S, NB, esc, dayLabel, row, group, section, sideText, chips, search, noHits, btn, mark, dot, hrefFor, filt, refreshPage, updateTabbar, toast, prose, appEl } = cs;
  function articleRow(a) {
    const unread = a.unread && !S.read.has(a.id);
    return row({ key: `article:${a.id}`, push: `article:${a.id}`, lead: `<span class="cs-cover cs-cover--sq">${Art.article(a.scene, a.id)}</span>`, title: esc(a.title), wrap: true, dot: unread,
      sub: `<span>${esc(D.read.sources[a.src].name)} · ${a.min}${NB}Min.</span>`, cls: 'cs-row--media' });
  }
  const roots = {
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
      const cl = [{ id: 'all', label: 'Alle', count: A.length }, { id: 'unread', label: 'Ungelesen', count: A.filter(a => a.unread && !S.read.has(a.id)).length }, ...tags.map(([id, label]) => ({ id, label, count: A.filter(a => a.tags.includes(id)).length }))];
      const match = a => (st.chip === 'all' || (st.chip === 'unread' ? a.unread && !S.read.has(a.id) : a.tags.includes(st.chip))) && (!st.q.trim() || a.title.toLowerCase().includes(st.q.trim().toLowerCase()));
      return {
        title: 'Artikel', count: A.length,
        sticky: search('Artikel durchsuchen', st.q, st.searching) + chips(cl, st.chip),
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
  };
  const details = {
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
  };
  const actions = {
    read: (b, id) => {
      const a = D.read.articles.find(x => x.id === id);
      const isRead = S.read.has(id) || !a.unread;
      if (isRead) { S.read.delete(id); a.unread = true; } else S.read.add(id);
      refreshPage(b.closest('.cs-page')); updateTabbar();
      appEl.querySelector('.cs-page.is-top .cs-footer .cs-btn')?.focus({ preventScroll: true });
      toast(isRead ? 'Als ungelesen markiert' : 'Als gelesen markiert');
    },
  };
  return {
    tabs: [{ id: 'home', label: 'Neu', icon: 'newspaper', badge: () => D.read.articles.filter(a => a.unread && !S.read.has(a.id)).length }, { id: 'list', label: 'Artikel', icon: 'book' }, { id: 'sources', label: 'Quellen', icon: 'rss' }],
    more: D.read.more,
    routes: { article: id => D.read.articles.some(x => x.id === id), source: id => !!D.read.sources[id] },
    roots, details, actions, api: { articleRow },
  };
};
