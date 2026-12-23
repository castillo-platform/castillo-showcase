// Renders the showcase from data.js (window.CASTILLO): hero castle and figures, one section per
// group with its apps and tiles, the platform, how it is built, plus the nav chips and the lightbox.
(() => {
  const D = window.CASTILLO;
  const $ = (s, el = document) => el.querySelector(s);
  const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  // Text in an app colour: darken the colour towards the ink until it reaches the contrast ratio on the
  // page beige (#f6f3ee, the darker of the two backgrounds). 4.6 for small text, 3.2 for the big
  // bold figures (large text). Icons and bars keep the bright colour.
  const lum = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)).reduce((a, v, i) => a + v * [0.2126, 0.7152, 0.0722][i], 0);
  const PAGE = lum('#f6f3ee');
  const inkFor = (hex, min = 4.6) => {
    if (!/^#[0-9a-f]{6}$/i.test(hex || '')) return hex;
    const from = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)), to = [0x1d, 0x24, 0x33];
    for (let t = 0; t <= 1; t += 0.02) {
      const out = '#' + from.map((v, i) => Math.round(v + (to[i] - v) * t).toString(16).padStart(2, '0')).join('');
      if ((PAGE + 0.05) / (lum(out) + 0.05) >= min) return out;
    }
    return '#1d2433';
  };

  // The same on a dark sheet (#1c212c): lighten towards white
  const paleFor = (hex) => {
    const from = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
    for (let t = 0; t <= 1; t += 0.02) {
      const out = '#' + from.map((v) => Math.round(v + (255 - v) * t).toString(16).padStart(2, '0')).join('');
      if ((lum(out) + 0.05) / (lum('#2a2f3b') + 0.05) >= 4.6) return out;
    }
    return '#ffffff';
  };

  // Line icons (24 grid, stroke), drawn for this page.
  const ICONS = {
    house: '<path d="M3 11 12 4l9 7"/><path d="M5 10v10h14V10"/><path d="M10 20v-6h4v6"/>',
    pizza: '<path d="M12 21 3.5 6.5a14 14 0 0 1 17 0z"/><path d="M5.2 9.4a11 11 0 0 1 13.6 0"/><circle cx="10" cy="12" r="1.2"/><circle cx="14" cy="14.5" r="1.2"/>',
    album: '<rect x="4" y="3" width="16" height="18" rx="2"/><circle cx="10" cy="10" r="2.5"/><path d="m14 14 2.5 3M7 17l3-3 2 2"/>',
    wallet: '<path d="M3 7a2 2 0 0 1 2-2h13v4"/><path d="M3 7v11a2 2 0 0 0 2 2h15V9H5a2 2 0 0 1-2-2z"/><circle cx="16" cy="14.5" r="1.3"/>',
    paper: '<path d="M14 3H6a1 1 0 0 0-1 1v16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V8z"/><path d="M14 3v5h5M8.5 13h7M8.5 17h5"/>',
    console: '<rect x="3" y="4" width="18" height="14" rx="2"/><path d="m7 9 3 2.5L7 14M12.5 14H17M9 21h6"/>',
    users: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0"/><path d="M16 4.5a3.5 3.5 0 0 1 0 7M18 14a6 6 0 0 1 3.5 6"/>',
    bench: '<path d="M4 20V10l8-6 8 6v10"/><path d="M9 20v-6h6v6"/>',
    brain: '<path d="M9 4a3 3 0 0 0-3 3 3 3 0 0 0-2 5 3 3 0 0 0 2 5 3 3 0 0 0 6 1V4.5A2.5 2.5 0 0 0 9 4z"/><path d="M15 4a3 3 0 0 1 3 3 3 3 0 0 1 2 5 3 3 0 0 1-2 5 3 3 0 0 1-6 1"/>',
    mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3.5 6.5 8.5 6 8.5-6"/>',
    cook: '<path d="M6 13h12v5a3 3 0 0 1-3 3H9a3 3 0 0 1-3-3z"/><path d="M4 13h16M9 9c0-2 2-2 2-4M13 9c0-2 2-2 2-4"/>',
    read: '<path d="M4 5h11v15H6a2 2 0 0 1-2-2z"/><path d="M15 9h5v9a2 2 0 0 1-2 2h-3M7.5 9h4M7.5 12.5h4M7.5 16h4"/>',
    music: '<path d="M9 18V5l11-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="17" cy="16" r="3"/>',
    chat: '<path d="M4 5h16v11H9l-5 4z"/><path d="M8 9.5h8M8 12.5h5"/>',
    fit: '<path d="M3 12h3l2.5-6 4 12 3-9 1.5 3H21"/>',
    check: '<rect x="4" y="4" width="16" height="16" rx="3"/><path d="m8 12 3 3 5-6"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
    brush: '<path d="M18 3 9 12l3 3 9-9z"/><path d="M9 12c-3 0-5 2-5 5 0 2-1 3-2 3 4 1 9 0 10-5"/>',
    crane: '<path d="M6 21V5h2v16M4 21h8M8 5h12l-3 3M17 8v5"/><rect x="15" y="13" width="4" height="3"/>',
    castle: '<path d="M4 21V9h3v3h3V6h4v6h3V9h3v12z"/><path d="M10.5 21v-4a1.5 1.5 0 0 1 3 0v4"/>',
    car: '<path d="M4 16v-4l2-5h12l2 5v4z"/><circle cx="7.5" cy="17" r="1.8"/><circle cx="16.5" cy="17" r="1.8"/><path d="M4 12h16"/>',
    keyboard: '<rect x="2" y="6" width="20" height="12" rx="2"/><path d="M6 10h.01M10 10h.01M14 10h.01M18 10h.01M7 14h10"/>',
    dragon: '<path d="M3 17c3 0 4-3 7-3s3 3 6 3 4-4 5-7c-3 1-4 0-6-2 0 3-2 4-4 4s-4-2-7 0"/><circle cx="17" cy="8.5" r=".6"/>',
    star: '<path d="m12 3 2.6 5.6 6 .7-4.5 4.1 1.2 6-5.3-3-5.3 3 1.2-6-4.5-4.1 6-.7z"/>',
    paw: '<circle cx="7" cy="10" r="1.8"/><circle cx="11" cy="6.5" r="1.8"/><circle cx="15.5" cy="7" r="1.8"/><circle cx="18.5" cy="11" r="1.8"/><path d="M8 17c0-3 2-5 4.5-5s4.5 2 4.5 4.5c0 2-1.5 3-3 3-1 0-1.5-.5-2.5-.5S9.5 20 9 20c-1 0-1-1.5-1-3z"/>',
    flute: '<path d="M4 20 18 6M16 4l4 4"/><circle cx="9" cy="15" r=".7"/><circle cx="11.5" cy="12.5" r=".7"/><circle cx="14" cy="10" r=".7"/>',
    dice: '<rect x="4" y="4" width="16" height="16" rx="3"/><circle cx="9" cy="9" r=".9"/><circle cx="15" cy="15" r=".9"/><circle cx="15" cy="9" r=".9"/><circle cx="9" cy="15" r=".9"/>',
    swap: '<path d="M4 8h14l-3-3M20 16H6l3 3"/>',
    plane: '<path d="M10.5 13.5 3 11l1.5-1.5 7.5 1L17 5.5a1.6 1.6 0 0 1 2.3 2.3L14.5 13l1 7.5L14 22l-2.5-7.5"/>',
    chart: '<path d="M4 20V4M4 20h16"/><path d="M8 16v-5M12 16V8M16 16v-3"/>',
    film: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M7 5v14M17 5v14M3 9.5h4M3 14.5h4M17 9.5h4M17 14.5h4"/>',
    globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18"/>',
    bot: '<rect x="4" y="8" width="16" height="11" rx="3"/><path d="M12 4v4M9 13h.01M15 13h.01M9.5 16h5"/>',
    browser: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 9h18M6.5 6.5h.01M9 6.5h.01"/>',
    layers: '<path d="m12 3 9 5-9 5-9-5z"/><path d="m3 13 9 5 9-5"/>',
    phone: '<rect x="7" y="2.5" width="10" height="19" rx="2.5"/><path d="M11 18.5h2"/>',
    shield: '<path d="M12 3 5 6v6c0 4.5 3 7.5 7 9 4-1.5 7-4.5 7-9V6z"/><path d="m9 12 2 2 4-4"/>',
    git: '<circle cx="6" cy="6" r="2.2"/><circle cx="6" cy="18" r="2.2"/><circle cx="18" cy="8" r="2.2"/><path d="M6 8.2v7.6M18 10.2c0 4-6 3-11 6"/>',
    door: '<path d="M5 21V4a1 1 0 0 1 1-1h12a1 1 0 0 1 1 1v17M3 21h18"/><path d="M14.5 12h.01"/>',
    grid: '<rect x="4" y="4" width="7" height="7" rx="2"/><rect x="13" y="4" width="7" height="7" rx="2"/><rect x="4" y="13" width="7" height="7" rx="2"/><rect x="13" y="13" width="7" height="7" rx="2"/>',
    plug: '<path d="M9 3v5M15 3v5M6 8h12v3a6 6 0 0 1-12 0zM12 17v4"/>',
    cog: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M4.2 4.2l2.1 2.1M17.7 17.7l2.1 2.1M2 12h3M19 12h3M4.2 19.8l2.1-2.1M17.7 6.3l2.1-2.1"/>',
    box: '<path d="m12 3 8 4.5v9L12 21l-8-4.5v-9z"/><path d="m4 7.5 8 4.5 8-4.5M12 12v9"/>',
    refresh: '<path d="M20 11a8 8 0 0 0-14.5-4.5L4 8M4 4v4h4M4 13a8 8 0 0 0 14.5 4.5L20 16M20 20v-4h-4"/>',
    key: '<circle cx="8" cy="15" r="4"/><path d="m11 12 8-8M16 7l3 3M14 9l2 2"/>',
    cloud: '<path d="M7 18h10a4 4 0 0 0 .5-8 6 6 0 0 0-11.4-1.5A4.5 4.5 0 0 0 7 18z"/>',
    lock: '<rect x="5" y="10" width="14" height="11" rx="2.5"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>',
    rocket: '<path d="M12 15c4-4 6-8 6-12-4 0-8 2-12 6l3 3zM9 12l-4 1 2-4M12 15l-1 4 4-2"/><circle cx="14" cy="9" r="1.2"/>',
    tag: '<path d="M3 12V4h8l10 10-8 8z"/><circle cx="7.5" cy="8" r="1.3"/>',
    heart: '<path d="M12 20s-7-4.5-7-10a4 4 0 0 1 7-2.5A4 4 0 0 1 19 10c0 5.5-7 10-7 10z"/>',
    server: '<rect x="4" y="4" width="16" height="7" rx="2"/><rect x="4" y="13" width="16" height="7" rx="2"/><path d="M8 7.5h.01M8 16.5h.01"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
    book: '<path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2z"/><path d="M4 19a2 2 0 0 1 2-2h13"/>',
    sparkle: '<path d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5 18 18M6 18l2.5-2.5M15.5 8.5 18 6"/>',
  };
  const icon = (name) => `<svg viewBox="0 0 24 24" aria-hidden="true">${ICONS[name] || ICONS.sparkle}</svg>`;
  // The app's own icon (icons/<id>.svg, copied from its repo); services without one keep a line icon
  const mark = (a) => (a.logo ? `<img class="logo" src="${esc(a.logo)}" alt="" width="64" height="64" decoding="async">` : icon(a.icon));

  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  // What iOS draws over an app: clock, island, signal, battery and the home bar. Sized in the
  // device's own points (393 wide iPhone, 820 wide iPad), so it scales with the frame.
  const signs = (x, y) => `<g transform="translate(${x} ${y})" fill="currentColor"><rect x="0" y="8" width="3.2" height="4.5" rx="1"/><rect x="4.8" y="5.6" width="3.2" height="6.9" rx="1"/><rect x="9.6" y="3" width="3.2" height="9.5" rx="1"/><rect x="14.4" y="0" width="3.2" height="12.5" rx="1"/><path d="M33 2.6c2.5 0 4.8 1 6.5 2.6l1.2-1.3A11.2 11.2 0 0 0 33 .8c-3 0-5.700 1.200-7.700 3.100l1.200 1.300A9.400 9.400 0 0 1 33 2.600zm0 4c1.400 0 2.700.5 3.700 1.400l1.200-1.300A7.200 7.200 0 0 0 33 4.800c-1.900 0-3.600.7-4.900 1.900l1.200 1.300c1-.9 2.300-1.400 3.700-1.400zm0 4 2.200-1.200a3.300 3.300 0 0 0-4.400 0l2.200 2.400z"/><rect x="48" y=".5" width="23" height="12" rx="3.600" fill="none" stroke="currentColor" opacity=".4"/><rect x="50" y="2.500" width="19" height="8" rx="2"/><rect x="72.500" y="4.500" width="1.600" height="4" rx=".8" opacity=".5"/></g>`;
  const osBar = (kind) => (kind === 'phone'
    ? `<svg class="os t" viewBox="0 0 393 59" aria-hidden="true"><text x="62" y="39" text-anchor="middle" fill="currentColor">9:41</text><rect x="133.500" y="13" width="126" height="37" rx="18.500" fill="#000"/>${signs(294, 26.500)}</svg><svg class="os b" viewBox="0 0 393 34" aria-hidden="true"><rect x="127" y="21" width="139" height="5" rx="2.500" fill="currentColor"/></svg>`
    : `<svg class="os t small" viewBox="0 0 820 24" aria-hidden="true"><text x="22" y="17.500" fill="currentColor">9:41</text>${signs(722, 6)}</svg><svg class="os b" viewBox="0 0 820 20" aria-hidden="true"><rect x="265" y="10" width="290" height="5" rx="2.500" fill="currentColor"/></svg>`);
  // Sweep: a change of look runs over an element as a growing circle, like the change of light in the
  // design system. A still copy of the old look lies beneath while the live element is uncovered.
  const sweep = (el, apply, x, y, ms = 850) => {
    if (calm || !el.animate) { apply(); return; }
    el.sweeping?.();
    const old = el.cloneNode(true), a = [el, ...el.querySelectorAll('*')], b = [old, ...old.querySelectorAll('*')];
    const moving = new Set(el.getAnimations({ subtree: true }).map((n) => n.effect?.target));
    a.forEach((n, i) => {
      b[i].removeAttribute('id');
      if (n.value !== undefined && n.tagName === 'INPUT') b[i].value = n.value;
      if (moving.has(n)) { const c = getComputedStyle(n); ['transform', 'translate', 'scale', 'opacity'].forEach((k) => { b[i].style[k] = c[k]; }); }
    });
    old.classList.add('sweep-old'); old.inert = true; old.setAttribute('aria-hidden', 'true');
    Object.assign(old.style, { left: `${el.offsetLeft}px`, top: `${el.offsetTop}px`, width: `${el.offsetWidth}px`, height: `${el.offsetHeight}px` });
    el.after(old);
    el.classList.add('sweep-new');
    apply();
    const r = Math.hypot(Math.max(x, el.offsetWidth - x), Math.max(y, el.offsetHeight - y));
    const run = el.animate([{ clipPath: `circle(0px at ${x}px ${y}px)` }, { clipPath: `circle(${r.toFixed(0)}px at ${x}px ${y}px)` }], { duration: ms, easing: 'cubic-bezier(.45, .05, .25, 1)' });
    const end = () => { old.remove(); el.classList.remove('sweep-new'); el.sweeping = null; run.cancel(); };
    el.sweeping = end;
    run.finished.then(end).catch(() => {});
  };
  const centre = (el, inside) => { const r = el.getBoundingClientRect(), o = inside.getBoundingClientRect(); return [r.left + r.width / 2 - o.left, r.top + r.height / 2 - o.top]; };
  // Sun that turns into a moon: a second disc slides over it, the rays draw in
  const sunMoon = `<svg class="sunmoon" viewBox="0 0 24 24" aria-hidden="true"><g class="rays">${Array.from({ length: 8 }, (_, k) => `<path d="M12 1.800v2.600" transform="rotate(${k * 45} 12 12)"/>`).join('')}</g><path class="moon" d="M19.500 14.200A8 8 0 0 1 9.800 4.500a8 8 0 1 0 9.700 9.700z"/><circle class="sun" cx="12" cy="12" r="4.600"/></svg>`;

  // Every screenshot in page order, for the lightbox's previous/next.
  const gallery = [];
  // Figures count up once they are on screen
  // A group with nothing to show is left out, in the sections and in the nav
  D.groups = D.groups.filter((g) => (g.apps || []).length + (g.games || []).length + (g.tiles || []).length > 0);
  // Figures that describe the page come from the page's own data
  const shown = { apps: D.groups.reduce((n, g) => n + (g.apps || []).filter((a) => !a.service).length + (g.games || []).length, 0), sites: D.groups.reduce((n, g) => n + (g.tiles || []).length, 0) };
  D.stats = D.stats.map((s) => (s.from ? { ...s, n: String(shown[s.from]) } : s)).filter((s) => s.n !== '0');
  $('#stats').innerHTML = D.stats.map((s) => `<div class="stat reveal" style="${s.color ? `--c:${s.color};--ct:${inkFor(s.color, 3.2)}` : ''}"><b data-n="${esc(s.n)}">${esc(s.n)}</b><span>${esc(s.label)}</span></div>`).join('');
  const countUp = (el) => {
    const target = Number(el.dataset.n);
    if (!Number.isFinite(target) || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const t0 = performance.now(), dur = 1400;
    const fmt = new Intl.NumberFormat('de-CH');
    const step = (t) => { const k = Math.min(1, (t - t0) / dur); el.textContent = fmt.format(Math.round(target * (1 - Math.pow(1 - k, 3)))); if (k < 1) requestAnimationFrame(step); };
    requestAnimationFrame(step);
  };
  const counted = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { countUp($('b', e.target)); counted.unobserve(e.target); } }), { threshold: 0.6 });
  document.querySelectorAll('.stat').forEach((el) => counted.observe(el));

  const apps = D.groups.flatMap((g) => [...(g.apps || []), ...(g.games || []), ...(g.tiles || [])].map((a) => ({ ...a, group: g.id })));

  // New on Castillo: dated cards, newest first, each opens its app
  const hrefOf = (id) => (id === D.design.app.id ? 'design' : id); // the design system has its own section
  const byId = Object.fromEntries([...apps, D.design.app].map((a) => [a.id, a])); // the design system has its own stage in #design and is not counted as an app
  $('#neu').innerHTML = `<div class="news-head"><b>Neu auf Castillo</b><span>die letzten Änderungen</span></div>
    <div class="news-row">${(D.news || []).filter((n) => byId[n.app]).map((n, k) => { const a = byId[n.app]; return `<a class="news-card" href="#${esc(hrefOf(a.id))}" style="--c:${a.color};--k:${k}"><span class="nc-top"><i>${mark(a)}</i><b>${esc(a.name)}</b><time>${esc(n.date)}</time></span><span class="nc-text">${esc(n.text)}</span></a>`; }).join('')}</div>`;

  // Films: short silent loops from the apps in their device, in one row; each plays only while it is on screen
  const films = (D.films || []).filter((f) => byId[f.app]);
  if (films.length) {
    const el = $('#film');
    el.hidden = false;
    el.innerHTML = `<div class="wrap news-head"><b>In Bewegung</b><span>kurze Filme aus den Apps, ohne Ton</span></div>
      <div class="film-row" tabindex="0" aria-label="Filme, seitlich blättern">${films.map((f, k) => { const a = byId[f.app]; return `<figure class="film-card ${f.wide ? 'wide' : 'tall'}" style="--c:${a.color};--k:${k}">
        <div class="film-dev${f.wide ? '' : ' real'}"><div class="film-scr"><video muted loop playsinline preload="none" poster="clips/${esc(f.clip)}.webp" data-src="clips/${esc(f.clip)}.mp4" aria-label="${esc(`${a.name}: ${f.text}`)}"></video>${f.wide ? '' : osBar('phone')}</div><button type="button" class="film-btn" aria-label="${esc(a.name)}: Film anhalten oder abspielen"></button></div>
        <figcaption><a href="#${esc(hrefOf(a.id))}"><i>${mark(a)}</i><b>${esc(a.name)}</b></a><span>${esc(f.text)}</span></figcaption></figure>`; }).join('')}</div>`;
    const start = (v) => { if (v.dataset.src) { v.src = v.dataset.src; v.removeAttribute('data-src'); } v.play().catch(() => {}); };
    const io = new IntersectionObserver((es) => es.forEach(({ target: v, isIntersecting: on }) => { if (!on) v.pause(); else if (!calm && !v.dataset.held) start(v); }), { threshold: 0.5 });
    el.querySelectorAll('video').forEach((v, k) => {
      const btn = v.closest('.film-dev').querySelector('.film-btn');
      io.observe(v);
      ['play', 'pause'].forEach((n) => v.addEventListener(n, () => btn.classList.toggle('paused', v.paused)));
      btn.classList.add('paused');
      const dusk = films[k].dusk; // seconds in which the film is dark: white clock
      if (dusk) v.addEventListener('timeupdate', () => v.parentElement.classList.toggle('bar-light', v.currentTime >= dusk[0] && v.currentTime < dusk[1]));
      btn.addEventListener('click', () => { if (v.paused) { delete v.dataset.held; start(v); } else { v.dataset.held = '1'; v.pause(); } });
    });
  }

  // A seeded random, so the sky and the castle look the same on every visit
  let seed = 7;
  const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
  // Clouds in three depths and a few birds; seeded, so the sky looks the same on every visit
  const cloud = '<path d="M20 50a18 18 0 0 1 4-35 26 26 0 0 1 48-6 20 20 0 0 1 30 14 16 16 0 0 1-2 27z"/>';
  $('#clouds').innerHTML = Array.from({ length: 9 }, (_, k) => {
    const depth = k % 3;
    return `<svg class="cloud" viewBox="0 0 120 56" style="--y:${(4 + rnd() * 34).toFixed(1)}%;--w:${[90, 150, 230][depth]}px;--o:${[0.55, 0.75, 0.95][depth]};--t:${[140, 95, 60][depth] + Math.round(rnd() * 30)}s;--d:-${Math.round(rnd() * 120)}s">${cloud}</svg>`;
  }).join('') + Array.from({ length: 4 }, (_, k) => `<svg class="bird" viewBox="0 0 26 12" style="--y:${(12 + k * 7 + rnd() * 6).toFixed(1)}%;--t:${38 + k * 9}s;--d:-${(k * 11).toFixed(0)}s"><path d="M2 8q5-6 11 0q6-6 11 0"/></svg>`).join('');

  // The castle: a keep in the middle, one tower per app spreading out, lower towards the edges
  const W = 1600, G = 540;
  const tower = (a, x, w, h, i) => {
    const y = G - h;
    const roof = rnd() < 0.42;
    let parts = `<rect class="body" x="${x}" y="${y}" width="${w}" height="${h}"/><rect class="shade" x="${x + w * 0.68}" y="${y}" width="${w * 0.32}" height="${h}"/>`;
    if (roof) {
      const top = y - Math.min(90, w * 1.5);
      parts += `<polygon class="roof" points="${x - 4},${y} ${x + w / 2},${top} ${x + w + 4},${y}"/>`;
      if (rnd() < 0.6) parts += `<rect x="${x + w / 2 - 1}" y="${top - 26}" width="2" height="27" fill="#5b4a36"/><path class="pennant" style="--d:-${rnd().toFixed(2)}s" d="M${x + w / 2 + 1} ${top - 25} l18 5 l-18 5z"/>`;
    }
    else {
      const m = Math.max(3, Math.round(w / 12));
      const mw = w / (m * 2 - 1);
      for (let k = 0; k < m; k++) parts += `<rect class="body" x="${(x + k * 2 * mw).toFixed(1)}" y="${y - 9}" width="${mw.toFixed(1)}" height="10"/>`;
    }
    const cols = w > 44 ? 2 : 1, ww = 7, wh = 12;
    for (let r = y + 22; r < G - 30; r += 30) {
      for (let c = 0; c < cols; c++) {
        const wx = cols === 1 ? x + w / 2 - ww / 2 : x + (c ? w * 0.62 : w * 0.24) - ww / 2;
        const lit = rnd() < 0.18;
        parts += `<rect class="win${lit ? ' lit' : ''}" x="${wx.toFixed(1)}" y="${r}" width="${ww}" height="${wh}" rx="3.5" style="--w:${(1.3 + rnd() * 3.5).toFixed(2)}s"/>`;
      }
    }
    return `<g class="tw" data-id="${esc(a.id)}" data-name="${esc(a.name)}" style="--c:${a.color};--d:${(0.15 + i * 0.045).toFixed(2)}s">${parts}</g>`;
  };
  const kw = 170, kx = W / 2 - kw / 2, kh = 400;
  const left = [], right = [];
  let lx = kx - 6, rx = kx + kw + 6;
  apps.forEach((a, i) => {
    const w = 30 + Math.round(rnd() * 22);
    const side = i % 2 ? left : right;
    const pos = side === right ? rx : lx - w;
    const dist = Math.abs(pos + w / 2 - W / 2) / (W / 2);
    const h = Math.round((330 - dist * 230) * (0.7 + rnd() * 0.45));
    side.push(tower(a, pos, w, Math.max(70, h), i));
    if (side === right) rx += w + 5; else lx -= w + 5;
  });
  const keep = `<g class="tw keep" data-id="plattform" data-name="Die Plattform" style="--c:#f4f1ea;--d:0s">
      <rect class="body" x="${kx}" y="${G - kh}" width="${kw}" height="${kh}"/><rect class="shade" x="${kx + kw * 0.7}" y="${G - kh}" width="${kw * 0.3}" height="${kh}"/>
      ${Array.from({ length: 7 }, (_, k) => `<rect class="body" x="${kx + k * (kw / 13) * 2}" y="${G - kh - 14}" width="${kw / 13}" height="15"/>`).join('')}
      <path class="gate" d="M${kx + kw / 2 - 30} ${G} V${G - 70} a30 30 0 0 1 60 0 V${G}z"/>
      ${[0, 1, 2].map((r) => [0, 1, 2].map((c) => `<rect class="win lit" x="${kx + 34 + c * 44}" y="${G - kh + 40 + r * 70}" width="14" height="24" rx="7" style="--w:${(0.8 + r * 0.3 + c * 0.2).toFixed(2)}s"/>`).join('')).join('')}
      <rect x="${kx + kw / 2 - 1.5}" y="${G - kh - 90}" width="3" height="78" fill="#5b4a36"/>
      <path class="flag" d="M${kx + kw / 2 + 1.5} ${G - kh - 88} h54 l-12 15 l12 15 h-54z"/>
    </g>`;
  const wall = `<rect class="wall" x="${lx}" y="${G - 110}" width="${rx - lx}" height="110"/>`;
  $('#castle').innerHTML = `<svg viewBox="0 ${G - 520} ${W} 540" aria-label="Eine Burg aus Apps">${wall}${left.join('')}${right.join('')}${keep}<rect class="ground" x="-200" y="${G}" width="${W + 400}" height="40"/></svg>`;

  // A tap on the sun: night falls over the castle, the windows light up
  const sunBtn = $('#sun');
  $('#stars').innerHTML = Array.from({ length: 46 }, (_, k) => `<i style="left:${(rnd() * 100).toFixed(1)}%;top:${(rnd() * 58).toFixed(1)}%;--s:${(1.5 + rnd() * 2.5).toFixed(1)}px;--d:-${(k * 0.37).toFixed(2)}s"></i>`).join('');
  sunBtn.addEventListener('click', () => {
    const hero = $('#hero'), on = !hero.classList.contains('night'), [x, y] = centre(sunBtn, hero);
    sweep(hero, () => { hero.classList.toggle('night', on); if (hpAt) hpShow(hpAt); sunBtn.setAttribute('aria-pressed', String(on)); }, x, y, 1300);
  });

  // Tooltip and click on a tower
  const tip = document.createElement('div');
  tip.className = 'tip';
  document.body.append(tip);
  const castle = $('#castle');
  castle.addEventListener('pointermove', (e) => {
    const t = e.target.closest('.tw');
    if (!t || e.pointerType !== 'mouse') { tip.classList.remove('on'); return; } // a finger opens the app at once and never leaves the tower
    tip.innerHTML = `<i style="--c:${t.style.getPropertyValue('--c')}"></i>${esc(t.dataset.name)}`;
    tip.style.left = `${e.clientX}px`; tip.style.top = `${e.clientY}px`;
    tip.classList.add('on');
  });
  castle.addEventListener('pointerleave', () => tip.classList.remove('on'));
  addEventListener('scroll', () => tip.classList.remove('on'), { passive: true });
  // A click: the tower shoots up with its windows lit, then the page travels to its app
  const enter = (id) => {
    const t = castle.querySelector(`.tw[data-id="${id}"]`);
    if (!t || calm) { goTo(id); return; }
    t.classList.add('go');
    setTimeout(() => goTo(id), 420);
    setTimeout(() => t.classList.remove('go'), 1600);
  };
  castle.addEventListener('click', (e) => { const t = e.target.closest('.tw'); if (t) enter(t.dataset.id); });

  // The phone over the castle shows the app that is looking out of its tower right now
  const hp = $('#hero-ph'), hpScr = $('.screen', hp);
  hpScr.insertAdjacentHTML('beforeend', osBar('phone'));
  const hpWide = matchMedia('(min-width: 1061px) and (min-height: 700px), (min-width: 761px) and (min-height: 1000px)');
  let hpAt = null, hpTurn = 0;
  const hpShow = async (a) => {
    const v = a.views?.find((x) => x.phone);
    if (!v || !hpWide.matches) return;
    const turn = ++hpTurn;
    const src = ($('#hero').classList.contains('night') && v.dark?.phone) || v.phone;
    const im = new Image(); im.alt = ''; im.src = src;
    try { await im.decode(); } catch { return; }
    if (turn !== hpTurn) return; // a newer app or a change of light came first
    const first = !hpAt;
    hpAt = a; hp.hidden = false;
    hp.setAttribute('aria-label', `${a.name} ansehen`);
    hpScr.classList.toggle('bar-light', src !== v.phone || !!v.light?.includes('phone'));
    hpScr.classList.toggle('veil', src === v.phone && !!v.veil?.includes('phone'));
    const old = [...hpScr.querySelectorAll('img')];
    hpScr.prepend(...old, im);
    $('.hp-name i', hp).innerHTML = mark(a); $('.hp-name b', hp).textContent = a.name;
    if (first || calm) { old.forEach((o) => o.remove()); return; }
    im.animate([{ clipPath: 'inset(62% 32% 14% 32% round 40px)', opacity: 0.4 }, { opacity: 1, offset: 0.3 }, { clipPath: 'inset(0 round 0px)' }], { duration: 620, easing: 'cubic-bezier(.3, .8, .25, 1)' }).finished.then(() => old.forEach((o) => o.remove())).catch(() => {});
    $('.hp-name', hp).animate([{ opacity: 0, translate: '0 8px' }, { opacity: 1, translate: '0 0' }], { duration: 400, easing: 'ease-out' });
  };
  hp.addEventListener('click', () => hpAt && enter(hpAt.id));

  // Every two seconds an app looks out over its tower. Only the towers right of the keep, clear of the text.
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const NS = 'http://www.w3.org/2000/svg';
    const list = [...castle.querySelectorAll('.tw')].filter((t) => byId[t.dataset.id]?.logo && byId[t.dataset.id].views?.some((v) => v.phone) && t.getBBox().x > W / 2);
    const gcd = (a, b) => (b ? gcd(b, a % b) : a);
    let hop = 4; while (hop > 1 && gcd(hop, list.length) > 1) hop -= 1; // every tower gets its turn
    let k = 0;
    const pop = () => {
      if (document.hidden || $('#hero').classList.contains('off') || !list.length) return;
      const t = list[(k = (k + hop) % list.length)], b = t.getBBox(), a = byId[t.dataset.id];
      hpShow(a);
      const g = document.createElementNS(NS, 'g');
      g.setAttribute('class', 'peek');
      g.innerHTML = `<g><rect x="${b.x + b.width / 2 - 29}" y="${b.y - 62}" width="58" height="58" rx="17"/><image href="${esc(a.logo)}" x="${b.x + b.width / 2 - 24}" y="${b.y - 57}" width="48" height="48"/></g>`;
      t.parentNode.append(g);
      setTimeout(() => g.remove(), 3400);
    };
    setTimeout(() => { pop(); setInterval(pop, 2800); }, 2600);
  }
  hpShow(byId.zuhause);

  // Parallax: the sky layers drift at different speeds while the hero is on screen
  const layers = [['.clouds', 0.35], ['.sunball', 0.28], ['.hills.far', 0.18], ['.hills.near', 0.1]].map(([q, k]) => [$(q), k]);
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let ticking = false;
  addEventListener('scroll', () => {
    if (still || ticking || ($('#hero').classList.contains('off') && scrollY > innerHeight * 1.5)) return;
    ticking = true;
    requestAnimationFrame(() => {
      const y = Math.min(scrollY, innerHeight * 1.2);
      layers.forEach(([el, k]) => { el.style.transform = `translate3d(0, ${(y * k).toFixed(1)}px, 0)`; });
      ticking = false;
    });
  }, { passive: true });

  const top = $('.top');

  // Groups
  // Three devices and 3–4 views: the tabs switch every device to the same view, crossfading
  const views3 = (a) => {
    const V = a.views;
    const dark = V[0]?.dark; // the first view also exists in the dark
    const layer = (kind) => V.map((v, k) => {
      if (!v[kind]) return '';
      const i = gallery.push({ kind, dark: k ? null : dark?.[kind], light: v.light?.includes(kind), veil: v.veil?.includes(kind), src: v[kind], cap: `${a.name}, ${v.title}: ${v.text}` }) - 1;
      const first = V.findIndex((x) => x[kind]);
      // only the first view loads with the page; the others get their src when they are next
      return `<img data-src="${esc(v[kind])}" alt="${esc(`${a.name}, ${v.title}`)}" data-i="${i}" data-v="${k}" class="${k === first ? 'on' : ''}" decoding="async">`;
    }).join('') + (kind === 'desktop' ? '' : osBar(kind)) + (dark?.[kind] ? `<div class="dk"><img data-dark="${esc(dark[kind])}" alt="" decoding="async">${kind === 'desktop' ? '' : osBar(kind)}</div>` : '');
    return `
      <div class="stage-wrap">
        <div class="trio${a.bar === 'light' ? ' bar-light' : ''}">
          <div class="pad" aria-hidden="true">${dark ? '<div class="dk"></div>' : ''}</div>
          ${dark ? `<button type="button" class="lamp" aria-pressed="false" aria-label="${esc(a.name)} dunkel zeigen">${sunMoon}</button>` : ''}
          ${V.some((v) => v.desktop) ? `<div class="dev desk" tabindex="0" role="button" aria-label="${esc(a.name)} am Desktop vergrössern"><div class="bar"><i></i><i></i><i></i></div><div class="screen">${layer('desktop')}</div></div>` : ''}
          ${V.some((v) => v.tablet) ? `<div class="dev tab" tabindex="0" role="button" aria-label="${esc(a.name)} auf dem iPad vergrössern"><div class="screen">${layer('tablet')}</div></div>` : ''}
          ${V.some((v) => v.phone) ? `<div class="dev ph" tabindex="0" role="button" aria-label="${esc(a.name)} auf dem iPhone vergrössern"><div class="screen">${layer('phone')}</div></div>` : ''}
        </div>
        <div class="views${V.length === 3 ? ' three' : ''}" role="tablist" aria-label="Sichten von ${esc(a.name)}">${V.map((v, k) => `
          <button type="button" role="tab" id="${esc(a.id)}-tab-${k}" aria-controls="${esc(a.id)}-panel" class="${k ? '' : 'on'}" data-v="${k}" aria-selected="${!k}" tabindex="${k ? -1 : 0}">
            <span class="n">${String(k + 1).padStart(2, '0')}</span><b>${esc(v.title)}</b><i class="bar"></i>
          </button>`).join('')}</div>
        <div class="caption" role="tabpanel" id="${esc(a.id)}-panel">${V.map((v, k) => `<p class="${k ? '' : 'on'}" data-v="${k}">${esc(v.text)}</p>`).join('')}</div>
      </div>`;
  };
  // In an explorer with several apps the inner div is the tab panel (role tabpanel is not allowed on article)
  const appHTML = (a, panel = false) => `
    <article class="app reveal${a.views?.length ? ' has-views' : ''}" id="${esc(a.id)}" style="--c:${a.color};--ct:${inkFor(a.color)}">
      <div class="app-in"${panel ? ` role="tabpanel" id="${esc(a.id)}-app" aria-labelledby="tab-${esc(a.id)}"` : ''}>
      <div class="app-text">
        <div class="app-head"><span class="icon">${mark(a)}</span><div><h3>${esc(a.name)}</h3><div class="who">${esc(a.who || '')}</div></div></div>
        <p class="pitch">${esc(a.pitch)}</p>
        <button type="button" class="more" aria-expanded="false">Was ${esc(a.name)} kann<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg></button>
        <ul class="feats">${(a.features || []).slice(0, 3).map((f, k) => `<li style="--k:${k}">${esc(f)}</li>`).join('')}</ul>
      </div>
      ${views3(a)}
      </div>
    </article>`;
  // Explorer: the group's apps as tabs over one shared stage
  const explorer = (list, noun = 'Apps', prevWord = 'Vorherige App', nextWord = 'Nächste App') => `
      <div class="explorer reveal">
        ${list.length > 1 ? `
        <div class="ex-bar">
          <div class="picker-wrap"><div class="picker" role="tablist" aria-label="${noun}">${list.map((a, k) => `<button type="button" role="tab" id="tab-${esc(a.id)}" aria-controls="${esc(a.id)}-app" data-app="${esc(a.id)}" class="${k ? '' : 'on'}" aria-selected="${!k}" style="--c:${a.color}"><i>${mark(a)}</i><b>${esc(a.name)}</b></button>`).join('')}</div></div>
          <div class="ex-nav"><button type="button" class="ex-step" data-step="-1" aria-label="${prevWord}"><svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg></button><span class="ex-count">1 / ${list.length}</span><button type="button" class="ex-step" data-step="1" aria-label="${nextWord}"><svg viewBox="0 0 24 24"><path d="M9 5l7 7-7 7"/></svg></button></div>
        </div>` : ''}
        <div class="panels">${list.map((a, k) => appHTML(a, list.length > 1).replace('class="app reveal', `class="app${k ? '' : ' on'}`)).join('')}</div>
        ${list.length > 1 ? `<div class="ex-foot"><button type="button" class="ex-next" data-step="1">${nextWord}: <i></i><b></b><svg viewBox="0 0 24 24"><path d="M5 12h14M13 6l6 6-6 6"/></svg></button></div>` : ''}
      </div>`;
  // Small sites: a tile with the first view's desktop shot
  const tileHTML = (t) => {
    const v = (t.views || [])[0];
    const src = v?.desktop || v?.phone;
    const thumb = src ? (() => { const i = gallery.push({ src, cap: `${t.name}: ${v.text}` }) - 1; return `<button type="button" class="thumb" data-i="${i}" aria-label="${esc(t.name)} vergrössern"><img src="${esc(src)}" alt="${esc(`${t.name}, ${v.title}`)}" loading="lazy" decoding="async"></button>`; })()
      : `<div class="thumb empty">${icon(t.icon)}</div>`;
    return `<article class="tile reveal" id="${esc(t.id)}" style="--c:${t.color}">${thumb}<div class="body"><h4>${esc(t.name)}</h4><p>${esc(t.pitch)}</p></div></article>`;
  };
  // Services without a screen of their own: a compact card with icon, pitch and what they do
  const serviceHTML = (a) => `
    <article class="service reveal" id="${esc(a.id)}" style="--c:${a.color}">
      <div class="app-head"><span class="icon">${mark(a)}</span><div><h3>${esc(a.name)}</h3><div class="who">${esc(a.who || '')}</div></div></div>
      <p>${esc(a.pitch)}</p>
      <ul class="feats">${(a.features || []).map((f, k) => `<li style="--k:${k}">${esc(f)}</li>`).join('')}</ul>
      <div class="tags">${(a.tags || []).map((t) => `<span>${esc(t)}</span>`).join('')}</div>
    </article>`;
  const gameShot = (g, cls) => {
    const v = (g.views || [])[0];
    const src = v?.desktop || v?.tablet || v?.phone;
    if (!src) return `<div class="${cls} empty">${icon(g.icon)}</div>`;
    const i = gallery.push({ src, cap: `${g.name}: ${v.text}` }) - 1;
    (g.views || []).slice(1).forEach((x) => { const s2 = x.desktop || x.tablet || x.phone; if (s2) gallery.push({ src: s2, cap: `${g.name}: ${x.text}` }); });
    return `<button type="button" class="${cls}" data-i="${i}" aria-label="${esc(g.name)} vergrössern"><img src="${esc(src)}" alt="${esc(`${g.name}, ${v.title}`)}" loading="lazy" decoding="async">${g.audience ? `<span class="tagline">${esc(g.audience)}</span>` : ''}</button>`;
  };
  // Games: the big ones get the device stage, the others a card with their first shot
  const gamesHTML = (list) => `
      ${list.some((g) => g.feature && g.views?.length) ? explorer(list.filter((g) => g.feature && g.views?.length), 'Spiele', 'Vorheriges Spiel', 'Nächstes Spiel') : ''}
      ${list.some((g) => !g.feature) ? `<div class="games-grid">${list.filter((g) => !g.feature).map((g) => `
        <article class="game reveal" id="${esc(g.id)}" style="--c:${g.color}">
          ${gameShot(g, 'shot')}
          <h4><i>${mark(g)}</i>${esc(g.name)}<small>${esc(g.who || '')}</small></h4>
          <p>${esc(g.pitch)}</p>
        </article>`).join('')}</div>` : ''}`;
  // A small castle in every group head: this group's towers in colour, the others grey
  const allApps = D.groups.flatMap((g) => [...(g.apps || []), ...(g.games || [])]);
  const miniCastle = (g) => {
    const mine = new Set([...(g.apps || []), ...(g.games || [])].map((a) => a.id));
    const hs = [44, 58, 36, 66, 50, 72, 40, 62, 46, 70, 54, 38, 64, 48, 60, 42, 68, 52];
    const w = 12, gap = 4;
    const bars = allApps.map((a, i) => {
      const h = hs[i % hs.length], x = i * (w + gap), on = mine.has(a.id);
      return `<g class="mt${on ? ' on' : ''}" style="--c:${on ? a.color : '#e3dccf'};--i:${i}"><rect x="${x}" y="${80 - h}" width="${w}" height="${h}" rx="2"/><rect x="${x}" y="${80 - h - 4}" width="3" height="4"/><rect x="${x + 4.5}" y="${80 - h - 4}" width="3" height="4"/><rect x="${x + 9}" y="${80 - h - 4}" width="3" height="4"/></g>`;
    }).join('');
    const W = allApps.length * (w + gap) - gap;
    return `<svg class="minicastle" viewBox="0 -4 ${W} 86" aria-hidden="true">${bars}<rect x="-6" y="80" width="${W + 12}" height="3" rx="1.5" class="mg"/></svg>`;
  };
  // Three big stages open their group: the house turns with the scroll, the money picture pulls back
  // from one card to the whole screen, and the night over the sandcastle takes rockets
  const sceneHTML = (g) => {
    const s = g.scene, a = byId[s.app];
    const text = `<div class="big-text"><p class="kicker"><i>${mark(a)}</i>${esc(a.name)}</p><h2>${esc(s.title)}</h2><div class="big-steps">${s.steps.map((t, k) => `<p class="${k ? '' : 'on'}">${esc(t)}</p>`).join('')}</div></div>`;
    if (s.kind === 'haus') return `<div class="big big-haus" data-scene="haus"><div class="big-pin"><canvas role="img" aria-label="Das Hausmodell dreht sich, danach werden die Wände durchsichtig"></canvas>${text}<div class="big-prog" aria-hidden="true"><i></i></div></div></div>`;
    if (s.kind === 'geld') return `<div class="big big-geld" data-scene="geld"><div class="big-pin">${text}<div class="big-stage"><div class="big-win"><div class="bar"><i></i><i></i><i></i></div><img data-src="scenes/finance-desktop.webp" width="3600" height="2250" alt="Finance am Desktop: Übersicht mit Treppe, Vermögen und nächsten Zahlungen"></div><div class="big-tab"><div class="screen"><img data-src="shots/finance-overview-tablet.webp" width="1640" height="2360" alt="Finance auf dem iPad: die Treppe von den Einnahmen zum Gesparten">${osBar('tablet')}</div></div><div class="big-ph"><div class="screen"><img data-src="scenes/finance-phone.webp" width="1376" height="2982" alt="Finance auf dem iPhone: die Treppe von den Einnahmen zum Gesparten">${osBar('phone')}</div></div></div></div></div>`;
    return `<div class="big big-fest" data-scene="fest"><div class="big-pin"><picture><source media="(max-aspect-ratio: 1/1)" srcset="scenes/nacht-hoch.webp"><img src="scenes/nacht-quer.webp" alt="Eine Sandburg am nächtlichen Strand" loading="lazy" decoding="async"></picture><div class="big-glow" aria-hidden="true"></div><canvas aria-hidden="true"></canvas>${text}<button type="button" class="big-fire"><svg viewBox="0 0 24 24" aria-hidden="true">${ICONS.rocket}</svg>Rakete starten</button></div></div>`;
  };
  $('#groups').innerHTML = D.groups.map((g, gi) => {
    const n = (g.apps || []).length + (g.games || []).length + (g.tiles || []).length;
    return `
    <section class="group${g.games ? ' games' : ''}" id="${esc(g.id)}">
      ${g.scene ? sceneHTML(g) : ''}
      <div class="wrap">
        ${g.scene ? '' : `<div class="section-head reveal">${miniCastle(g)}<p class="kicker">${esc(g.kicker)}</p><h2><span class="mask"><span>${esc(g.title)}</span></span><span class="count">${g.count ? esc(g.count) : `${n}&nbsp;${(g.apps || []).every((x) => x.service) && g.apps?.length ? (n === 1 ? 'Dienst' : 'Dienste') : n === 1 ? (g.games ? 'Spiel' : 'App') : g.games ? 'Spiele' : g.tiles ? 'Seiten' : 'Apps'}`}</span></h2>${g.sub ? `<p class="sub">${esc(g.sub)}</p>` : ''}</div>`}
        ${g.apps?.some((x) => x.views?.length) ? explorer(g.apps.filter((x) => x.views?.length)) : ''}
        ${g.apps?.some((x) => !x.views?.length) ? `<div class="services">${g.apps.filter((x) => !x.views?.length).map(serviceHTML).join('')}</div>` : ''}
        ${g.games?.length ? gamesHTML(g.games) : ''}
        ${g.tiles?.length ? `<div class="tiles">${g.tiles.map(tileHTML).join('')}</div>` : ''}
      </div>
    </section>`;
  }).join('');


  // Animations that repaint stop while their section is off screen
  new IntersectionObserver(([e]) => $('#hero').classList.toggle('off', !e.isIntersecting)).observe($('#hero'));

  // Platform: figures, the architecture with its flows, the delivery conveyor and the stack
  // Design system: a stage in the colour of the chosen app, with working components on it. The apps
  // take turns for one round while it is on screen; the first touch hands it to the visitor.
  {
    const S = D.design;
    const pick = S.apps.map((id) => byId[id]);
    const box = $('#ds');
    const check = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
    box.innerHTML = `
      <div class="ds-ctl">
        <div class="ds-top"><p class="kicker">Design System</p><button type="button" class="ds-lamp" role="switch" aria-checked="false" aria-label="Dunkel"><span>${sunMoon}</span></button></div>
        <h2>Eine Vorlage, <span>jede App</span></h2>
        <p class="sub">${esc(S.lead)}</p>
        <div class="ds-apps" role="radiogroup" aria-label="App wählen">${pick.map((a, k) => `<button type="button" role="radio" aria-checked="${!k}" aria-label="${esc(a.name)}" tabindex="${k ? -1 : 0}" data-app="${a.id}" style="--c:${a.color}"><i>${mark(a)}</i><span>${esc(a.name)}</span></button>`).join('')}</div>
        <label class="ds-round"><span>Rundung <output>mittel</output></span><input type="range" min="0" max="4" step="1" value="2" aria-label="Rundung"></label>
        <div class="ds-more">
          <a class="ds-link" href="${esc(S.url)}" rel="noopener">Design System öffnen <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 17L17 7M9 7h8v8"/></svg></a>
          <div class="ds-figs">${S.figures.map((f) => `<div><b data-n="${esc(f.n)}">${esc(f.n)}</b><span>${esc(f.label)}</span></div>`).join('')}</div>
        </div>
      </div>
      <div class="ds-stage">
        <div class="ds-card c-switch"><span>Erinnern</span><button type="button" role="switch" aria-checked="true" aria-label="Erinnern"><i></i></button></div>
        <div class="ds-card c-step"><span>Portionen</span><div><button type="button" data-d="-1" aria-label="Weniger">−</button><b aria-live="polite">4</b><button type="button" data-d="1" aria-label="Mehr">+</button></div></div>
        <div class="ds-card c-ring" aria-hidden="true"><svg viewBox="0 0 64 64"><circle cx="32" cy="32" r="26"/><circle class="v" cx="32" cy="32" r="26" pathLength="100"/></svg><span><b></b>Woche</span></div>
        <div class="ds-card c-ask" aria-hidden="true"><span class="dots"><i></i><i></i><i></i></span><span>KI liest den Beleg</span></div>
        <div class="ds-scr">${osBar('phone')}<div class="ds-in"></div><div class="ds-toast" role="status"></div></div>
      </div>`;
    const NAMES = ['eckig', 'wenig', 'mittel', 'weich', 'rund'], R = [2, 8, 14, 20, 26];
    const scr = $('.ds-in', box), toast = $('.ds-toast', box), lamp = $('.ds-lamp', box);
    let toastT = 0;
    const paint = (a) => {
      const t = S.screens[a.id];
      box.style.setProperty('--a', a.color); box.style.setProperty('--btn', inkFor(a.color)); box.style.setProperty('--at-l', inkFor(a.color)); box.style.setProperty('--at-d', paleFor(a.color));
      $('.c-ring b', box).textContent = `${t.ring}%`; box.style.setProperty('--ring', t.ring);
      toast.classList.remove('on');
      scr.innerHTML = `<header><i>${mark(a)}</i><b>${esc(t.title)}</b></header>
        <div class="ds-hero"><span>${esc(t.kicker)}</span><strong>${esc(t.big)}</strong><div class="ds-bars" aria-hidden="true">${t.bars.map((h, k) => `<i style="--h:${h}%;--k:${k}"${k === t.bars.length - 1 ? ' class="on"' : ''}></i>`).join('')}</div></div>
        <div class="ds-seg" style="--n:${t.seg.length}"><i aria-hidden="true"></i>${t.seg.map((x, k) => `<button type="button" aria-pressed="${!k}" data-k="${k}">${esc(x)}</button>`).join('')}</div>
        <ul>${t.rows.map(([l, r], k) => `<li style="--k:${k}"><i></i><b>${esc(l)}</b><span>${esc(r)}</span></li>`).join('')}</ul>
        <button type="button" class="ds-go">${esc(t.go)}</button>`;
    };
    const btns = [...box.querySelectorAll('.ds-apps button')];
    const choose = (b) => {
      const a = byId[b.dataset.app], [x, y] = centre(b, box);
      // the new look spreads from its button over everything on the stage
      sweep(box, () => {
        btns.forEach((o) => { o.setAttribute('aria-checked', String(o === b)); o.tabIndex = o === b ? 0 : -1; });
        box.style.setProperty('--bg', a.color); paint(a);
      }, x, y);
    };
    const light = () => { const on = !box.classList.contains('dark'), [x, y] = centre(lamp, box); sweep(box, () => { box.classList.toggle('dark', on); lamp.setAttribute('aria-checked', String(on)); }, x, y, 1000); };
    lamp.addEventListener('click', light);
    // One round on its own, then rest
    const round1 = ['app', 'app', 'light', 'app', 'app', 'light', 'app', 'app'];
    let auto = still ? 0 : round1.length, timer = 0, seen = false;
    const tick = () => { clearTimeout(timer); if (seen && auto > 0) timer = setTimeout(() => { const what = round1[round1.length - auto]; auto -= 1; if (what === 'light') light(); else choose(btns[(btns.findIndex((x) => x.getAttribute('aria-checked') === 'true') + 1) % btns.length]); tick(); }, 2800); };
    const mine = () => { auto = 0; clearTimeout(timer); };
    box.addEventListener('pointerdown', mine); box.addEventListener('focusin', mine);
    new IntersectionObserver(([e]) => { seen = e.isIntersecting; box.classList.toggle('off', !seen); tick(); }, { threshold: 0.35 }).observe(box);
    btns.forEach((b, j) => {
      b.addEventListener('click', () => choose(b));
      b.addEventListener('keydown', (e) => { const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]; if (!d) return; e.preventDefault(); const t = btns[(j + d + btns.length) % btns.length]; choose(t); t.focus(); });
    });
    scr.addEventListener('click', (e) => {
      const seg = e.target.closest('.ds-seg button');
      if (seg) {
        seg.parentElement.style.setProperty('--at-k', seg.dataset.k);
        seg.parentElement.querySelectorAll('button').forEach((x) => x.setAttribute('aria-pressed', String(x === seg)));
        const bars = [...scr.querySelectorAll('.ds-bars i')], hs = bars.map((x) => x.style.getPropertyValue('--h'));
        bars.forEach((x, k) => x.style.setProperty('--h', hs[(k + 2) % hs.length]));
      } else if (e.target.closest('.ds-go')) {
        toast.innerHTML = `${check}Gespeichert`; toast.classList.add('on');
        clearTimeout(toastT); toastT = setTimeout(() => toast.classList.remove('on'), 2200);
      }
    });
    $('.c-switch button', box).addEventListener('click', (e) => { const b = e.currentTarget; b.setAttribute('aria-checked', String(b.getAttribute('aria-checked') !== 'true')); });
    $('.c-step', box).addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; const n = $('.c-step b', box); n.textContent = Math.max(1, Math.min(12, Number(n.textContent) + Number(b.dataset.d))); });
    const range = $('input', box);
    const round = () => { $('output', box).textContent = NAMES[range.value]; box.style.setProperty('--r', `${R[range.value]}px`); range.setAttribute('aria-valuetext', NAMES[range.value]); };
    range.addEventListener('input', round);
    box.style.setProperty('--bg', pick[0].color);
    paint(pick[0]); round();
  }

  const P = D.platform;
  $('#platform-lead').textContent = P.lead;
  $('#figs').innerHTML = P.figures.map((f, k) => `<div class="fig reveal" style="--c:${f.color};--ct:${inkFor(f.color, 3.2)};--k:${k}"><b data-n="${esc(f.n)}">${esc(f.n)}</b><span>${esc(f.label)}</span></div>`).join('');
  document.querySelectorAll('.fig').forEach((el) => counted.observe(el));

  // Architecture
  const N = Object.fromEntries(P.nodes.map((n) => [n.id, n]));
  const NW = 196, NH = 78;
  const mid = (n) => [n.x + NW / 2, n.y + NH / 2];
  const edgePath = ([a, b]) => {
    if (P.routes?.[`${a}>${b}`]) return P.routes[`${a}>${b}`];
    const A = N[a], B = N[b];
    const [ax, ay] = mid(A), [bx, by] = mid(B);
    // leave and enter on the facing sides
    let x1, y1, x2, y2;
    if (Math.abs(bx - ax) >= Math.abs(by - ay)) { x1 = ax + Math.sign(bx - ax) * NW / 2; y1 = ay; x2 = bx - Math.sign(bx - ax) * NW / 2; y2 = by; }
    else { x1 = ax; y1 = ay + Math.sign(by - ay) * NH / 2; x2 = bx; y2 = by - Math.sign(by - ay) * NH / 2; }
    const cx = (x1 + x2) / 2;
    return Math.abs(y2 - y1) < 2 || Math.abs(x2 - x1) < 2 ? `M${x1} ${y1}L${x2} ${y2}` : (Math.abs(bx - ax) >= Math.abs(by - ay) ? `M${x1} ${y1}C${cx} ${y1} ${cx} ${y2} ${x2} ${y2}` : `M${x1} ${y1}C${x1} ${(y1 + y2) / 2} ${x2} ${(y1 + y2) / 2} ${x2} ${y2}`);
  };
  const ek = (e) => e.join('>');
  const nodeSvg = (n) => `
    <g class="anode${n.home ? ' home' : ''}${n.cloud ? ' cloud' : ''}" data-id="${n.id}" style="--c:${n.c}">
      <rect x="${n.x}" y="${n.y}" width="${NW}" height="${NH}" rx="16"/>
      <rect class="ic" x="${n.x + 9}" y="${n.y + 19}" width="40" height="40" rx="11"/>
      <svg x="${n.x + 18}" y="${n.y + 28}" width="22" height="22" viewBox="0 0 24 24" class="ig">${ICONS[n.i] || ICONS.sparkle}</svg>
      <text x="${n.x + 57}" y="${n.y + 35}" class="nt">${esc(n.t)}</text>
      <text x="${n.x + 57}" y="${n.y + 57}" class="ns">${esc(n.s)}</text>
    </g>`;
  const flowBtns = P.flows.map((f, k) => `<button type="button" aria-pressed="${!k}" class="flow-btn${k ? '' : ' on'}" data-flow="${f.id}" style="--c:${f.c}"><i>${icon(f.i)}</i>${esc(f.t)}<span class="fbar"></span></button>`).join('');
  $('#arch').innerHTML = `
    <span class="abb">Abb. 1</span><div class="viz-head"><h3>Architektur</h3><p>Ablauf wählen, der Weg leuchtet auf</p></div>
    <div class="flows" role="group" aria-label="Abläufe">${flowBtns}</div>
    <div class="board">
      <svg viewBox="0 0 1480 660" role="img" aria-label="Architektur von Castillo">
        <defs>${['ah', 'ahon'].map((id) => `<marker id="${id}" viewBox="0 0 10 10" refX="9" refY="5" markerUnits="userSpaceOnUse" markerWidth="${id === 'ah' ? 12 : 17}" markerHeight="${id === 'ah' ? 12 : 17}" orient="auto"><path d="M0 0 10 5 0 10z"/></marker>`).join('')}</defs>
        <rect class="homebox" x="545" y="20" width="705" height="512" rx="26"/>
        <text x="566" y="46" class="hb">HEIMSERVER · K3S</text>
        ${P.edges.map((e) => `<path class="aedge" data-e="${ek(e)}" d="${edgePath(e)}"/>`).join('')}
        <g class="pkts"></g>
        ${P.nodes.map(nodeSvg).join('')}
      </svg>
    </div>
    <div class="flow-steps">${P.flows.map((f, k) => { const seq = [f.path[0][0], ...f.path.map((e) => e[1])]; return `<ol class="${k ? '' : 'on'}" data-flow="${f.id}" style="--c:${f.c}">${seq.map((id, j) => `<li style="--j:${j}"><i style="--nc:${N[id].c}">${icon(N[id].i)}</i><b>${esc(N[id].t)}</b><span>${esc(N[id].s)}</span></li>`).join('')}</ol>`; }).join('')}</div>
    <div class="flow-caption">${P.flows.map((f, k) => `<p class="${k ? '' : 'on'}" data-flow="${f.id}">${esc(f.text)}</p>`).join('')}</div>`;
  {
    const board = $('#arch'), svg = $('#arch .board svg'), pk = $('#arch .pkts');
    let fi = 0, ftimer = 0, fheld = false, fseen = false;
    const showFlow = (k) => {
      fi = (k + P.flows.length) % P.flows.length;
      const f = P.flows[fi];
      const on = new Set(f.path.map(ek)), nodes = new Set(f.path.flat());
      board.style.setProperty('--fc', f.c);
      board.querySelectorAll('.flow-btn').forEach((b, j) => { b.classList.toggle('on', j === fi); b.setAttribute('aria-pressed', String(j === fi)); });
      board.querySelectorAll('.flow-caption p, .flow-steps ol').forEach((p) => p.classList.toggle('on', p.dataset.flow === f.id));
      svg.querySelectorAll('.aedge').forEach((e) => e.classList.toggle('on', on.has(e.dataset.e)));
      svg.querySelectorAll('.anode').forEach((n) => { n.classList.toggle('on', nodes.has(n.dataset.id)); n.classList.toggle('off', !nodes.has(n.dataset.id)); });
      // packets travel the path one hop after another
      pk.innerHTML = f.path.map((e, j) => { const begin = `${(j * 0.55).toFixed(2)}s;pk${fi}.end+${(j * 0.55).toFixed(2)}s`; return `<circle r="6" class="pkt" visibility="hidden"><set attributeName="visibility" to="visible" begin="${begin}"/><animateMotion dur="1.1s" begin="${begin}" repeatCount="1" fill="freeze" path="${edgePath(e)}" ${j === f.path.length - 1 ? `id="pk${fi}"` : ''}/></circle>`; }).join('');
      try { svg.setCurrentTime(0); } catch {}
    };
    const ftick = () => { clearTimeout(ftimer); board.classList.toggle('playing', fseen && !fheld && !still); if (fseen && !fheld && !still) ftimer = setTimeout(() => { showFlow(fi + 1); ftick(); }, 6000); };
    board.querySelectorAll('.flow-btn').forEach((b, j) => b.addEventListener('click', () => { fheld = true; $('.flow-caption', board).setAttribute('aria-live', 'polite'); showFlow(j); ftick(); }));
    new IntersectionObserver(([e]) => { fseen = e.isIntersecting; if (fseen && !still) svg.unpauseAnimations(); else svg.pauseAnimations(); ftick(); }, { threshold: 0.3 }).observe(board);
    showFlow(0);
  }

  // Under the hood: four small screens at work and the wall of logos. All are staged examples, and
  // they run in CSS so they rest off screen (.off) and stand complete without motion.
  {
    const log = [['$', 'git push'], ['•', 'Webhook ist da, Build startet'], ['✓', 'Go-Tests'], ['✓', 'Oberfläche gebaut und geprüft'], ['✓', 'iPhone-Tests in Chrome und Safari'], ['✓', 'Release v1.9.0'], ['•', 'Flux rollt aus'], ['✓', 'Live, ohne Unterbruch']];
    const agents = [['Oberfläche', 'baut', '#e0477c', 'brush'], ['Server', 'programmiert', '#4f8df5', 'server'], ['Tests', 'klickt sich durch', '#2fb380', 'check'], ['Review', 'sucht Fehler', '#9b7bea', 'shield']];
    const wave = (h, a, f) => { let d = `M0 ${h}`; for (let x = 0; x <= 800; x += 10) d += `L${x} ${(h - a * (Math.sin(x / 400 * Math.PI * 2 * f) * 0.5 + Math.sin(x / 400 * Math.PI * 2 * (f + 3)) * 0.28 + Math.sin(x / 400 * Math.PI * 2 * (f * 2 + 5)) * 0.14)).toFixed(1)}`; return d; };
    const line = (h, a, f, c) => { const d = wave(h, a, f); return `<path d="${d}L800 130L0 130z" fill="${c}" opacity=".1"/><path d="${d}" fill="none" stroke="${c}" stroke-width="2.5"/>`; };
    $('#hood').innerHTML = `
      <article class="hd term reveal"><h3>Jede Änderung geht von selbst live</h3><p>Ein Push genügt, den Rest macht die eigene CI.</p>
        <div class="tty"><div class="tb"><i></i><i></i><i></i></div>${log.map(([m, t], k) => `<div class="ln${m === '✓' ? ' ok' : ''}" style="--k:${k}"><b>${m}</b><span>${esc(t)}</span></div>`).join('')}<div class="ttyc" style="--k:${log.length}"></div></div></article>
      <article class="hd pods reveal"><h3>Kein Unterbruch beim Update</h3><p>Die neue Version übernimmt erst, wenn sie antwortet.</p>
        <div class="pd">${['Cook', 'Read', 'Finance', 'Zuhause', 'Paper', 'Ferien', 'Chat', 'Listen', 'Haus'].map((n, k) => { const a = apps.find((x) => x.name === n); return `<div style="--k:${k};--c:${a?.color}"><i>${a ? mark(a) : ''}</i><span class="v"><em>v1.8</em><em>v1.9</em></span><span class="led"></span></div>`; }).join('')}</div></article>
      <article class="hd graf reveal"><h3>Alles gemessen</h3><p>Logs und Messwerte jeder App an einem Ort.</p>
        <div class="gf"><div class="gk"><span><b>Anfragen</b><i style="--c:#f46800"></i></span><span><b>Antwortzeit</b><i style="--c:#4f8df5"></i></span></div><div class="gw"><svg viewBox="0 0 800 130" preserveAspectRatio="none" aria-hidden="true">${line(72, 46, 2, '#f46800')}${line(98, 24, 3, '#4f8df5')}</svg></div></div></article>
      <article class="hd crew reveal"><h3>Agenten arbeiten im Team</h3><p>Mehrere bauen und prüfen gleichzeitig, eine Person entscheidet.</p>
        <div class="cw">${agents.map(([n, t, c, i], k) => `<div class="ag" style="--c:${c};--k:${k}"><i>${icon(i)}</i><div><b>${n}</b><span>${t}</span><u></u></div><em>${icon('check')}</em></div>`).join('')}</div></article>
      <article class="hd lwall reveal"><div class="wt"><h3>Womit es gebaut ist</h3><p class="say" aria-live="polite"><b></b><span></span></p></div>
        <div class="lg">${P.tech.map(([n, f, c], k) => `<button type="button" style="--c:${c};--k:${k}" data-k="${k}" aria-label="${esc(n)}"><i style="--u:url(logos/tech/${f}.svg)"></i><span>${esc(n)}</span></button>`).join('')}</div></article>`;
    // The spotlight walks over the logos and says what each does, until the visitor picks one
    const wall = $('.lwall'), tiles = [...wall.querySelectorAll('button')], say = $('.say', wall);
    let k = 0, timer = 0, own = still;
    const light = (n) => { k = (n + tiles.length) % tiles.length; tiles.forEach((t, j) => t.classList.toggle('on', j === k)); $('b', say).textContent = P.tech[k][0]; $('span', say).textContent = P.tech[k][3]; say.style.setProperty('--ct', inkFor(P.tech[k][2])); if (!still) say.animate([{ opacity: 0, translate: '0 6px' }, { opacity: 1, translate: '0 0' }], { duration: 350, easing: 'ease-out' }); };
    say.setAttribute('aria-live', 'off');
    light(0);
    tiles.forEach((t, j) => { const mine = () => { own = true; clearInterval(timer); say.setAttribute('aria-live', 'polite'); if (j !== k) light(j); }; t.addEventListener('click', mine); t.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') mine(); }); });
    wall.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse' && !still) { own = false; clearInterval(timer); timer = setInterval(() => light(k + 7), 2200); } });
    new IntersectionObserver(([e]) => { clearInterval(timer); if (e.isIntersecting && !own) timer = setInterval(() => light(k + 7), 2200); }, { threshold: 0.3 }).observe(wall);
    document.querySelectorAll('.hd').forEach((h) => new IntersectionObserver(([e]) => h.classList.toggle('off', !e.isIntersecting)).observe(h));
  }

  // How it is built: the loop of a change around the owner
  const H = D.how;
  $('#how-lead').textContent = H.lead;
  {
    const L = H.loop, R0 = 210, cx = 300, cy = 270;
    const pos = (k) => { const a = -Math.PI / 2 + (k / L.length) * Math.PI * 2; return [cx + R0 * Math.cos(a), cy + R0 * Math.sin(a)]; };
    const ring = `M${cx} ${cy - R0}A${R0} ${R0} 0 1 1 ${cx - 0.01} ${cy - R0}`;
    const dur = 14;
    $('#loop').innerHTML = `
      <div class="loop">
        <svg viewBox="0 0 600 540" role="img" aria-label="Der Weg einer Änderung">
          <path d="${ring}" class="ring"/>
          <path d="${ring}" class="ring-run" pathLength="100"/>
          <circle r="9" class="orb"><animateMotion dur="${dur}s" repeatCount="indefinite" path="${ring}"/></circle>
          <text x="${cx}" y="${cy - 8}" class="lc1" text-anchor="middle">Eine Änderung</text>
          <text x="${cx}" y="${cy + 22}" class="lc2" text-anchor="middle">einmal rundherum</text>
        </svg>
        ${L.map((n, k) => { const [x, y] = pos(k); return `<div class="lnode" style="--c:${n.c};--x:${(x / 6).toFixed(2)}%;--y:${(y / 5.4).toFixed(2)}%;--d:${(k / L.length * dur).toFixed(2)}s;--dur:${dur}s"><i>${icon(n.i)}</i><b>${esc(n.t)}</b><span>${esc(n.s)}</span></div>`; }).join('')}
      </div>
      <div class="loop-figs">${H.cards.map((c, k) => `<div class="fig reveal" style="--c:${c.color};--ct:${inkFor(c.color, 3.2)};--k:${k}"><b data-n="${esc(c.big)}">${esc(c.big)}</b><span>${esc(c.title)}</span></div>`).join('')}</div>`;
    document.querySelectorAll('.loop-figs .fig').forEach((el) => counted.observe(el));
  }

  // Commits per day: one bar a day, milestone days in amber with a dot, bars grow when seen
  const C = H.commits || [];
  if (C.length) {
    const tl = Object.fromEntries((H.timeline || []).map((t) => [t.date.split('.').reverse().join('-'), t.text]));
    const max = Math.max(...C.map(([, n]) => n));
    const top = Math.ceil(max / 100) * 100;
    const box0 = $('#commits'), pad0 = getComputedStyle(box0);
    const W = Math.max(300, Math.round(box0.clientWidth - parseFloat(pad0.paddingLeft) - parseFloat(pad0.paddingRight))), narrow = W < 600; // drawn 1:1, so the labels keep their size
    const Hh = 300, padL = 44, padB = 34, padT = 26;
    const bw = (W - padL) / C.length;
    const y = (n) => padT + (Hh - padT - padB) * (1 - n / top);
    const fmt = new Intl.NumberFormat('de-CH');
    const day = (d) => `${+d.slice(8)}.${+d.slice(5, 7)}.`;
    const grid = [0, top / 2, top].map((v) => `<line x1="${padL}" x2="${W}" y1="${y(v)}" y2="${y(v)}" class="g"/><text x="${padL - 8}" y="${y(v) + 4}" class="ax" text-anchor="end">${fmt.format(v)}</text>`).join('');
    const bars = C.map(([d, n], i) => {
      const x = padL + i * bw + 1, w = bw - 2, h = Math.max(n ? 3 : 0, (Hh - padT - padB) * n / top), yy = Hh - padB - h;
      const ms = tl[d];
      const tip = `${day(d)} · ${fmt.format(n)} Commits${ms ? ` · ${ms}` : ''}`;
      return `<g class="day${ms ? ' ms' : ''}" style="--i:${i}" data-tip="${esc(tip)}">
        <rect class="hit" x="${padL + i * bw}" y="${padT}" width="${bw}" height="${Hh - padT - padB}"/>
        <path class="bar" d="M${x} ${Hh - padB}V${yy + Math.min(4, h)}q0-4 4-4h${w - 8}q4 0 4 4V${Hh - padB}z"/>
        ${ms ? `<circle cx="${x + w / 2}" cy="${yy - 10}" r="4.5" class="pin"/>` : ''}
        ${i % (narrow ? 14 : W < 900 ? 7 : 4) === 0 ? `<text x="${x + w / 2}" y="${Hh - 12}" class="ax" text-anchor="middle">${day(d)}</text>` : ''}
      </g>`;
    }).join('');
    const total = C.reduce((a, [, n]) => a + n, 0);
    $('#commits').innerHTML = `
      <figcaption><b>Commits pro Tag</b><span>${fmt.format(total)} vom ${day(C[0][0])} bis ${day(C[C.length - 1][0])}, Tage mit Meilenstein in Gelb</span></figcaption>
      <div class="plot"><svg viewBox="0 0 ${W} ${Hh}" role="img" aria-label="Commits pro Tag, ${fmt.format(total)} insgesamt">${grid}${bars}<line x1="${padL}" x2="${W}" y1="${Hh - padB}" y2="${Hh - padB}" class="base"/></svg><div class="ctip" role="status"></div></div>
      <table class="sr"><caption>Commits pro Tag</caption><tr><th>Tag</th><th>Commits</th></tr>${C.map(([d, n]) => `<tr><td>${day(d)}</td><td>${n}</td></tr>`).join('')}</table>`;
    const plot = $('#commits .plot'), ctip = $('#commits .ctip');
    const showTip = (g) => {
      const r = g.querySelector('.hit').getBoundingClientRect(), pr = plot.getBoundingClientRect();
      ctip.textContent = g.dataset.tip; ctip.style.left = '0px';
      const half = ctip.offsetWidth / 2, bt = g.querySelector('.bar').getBoundingClientRect().top - pr.top;
      ctip.style.left = `${Math.min(pr.width - half, Math.max(half, r.left - pr.left + r.width / 2))}px`;
      ctip.style.top = `${Math.max(ctip.offsetHeight + 2, bt - (g.classList.contains('ms') ? 20 : 8))}px`; // right above its bar
      ctip.classList.add('on');
      plot.querySelectorAll('.day').forEach((x) => x.classList.toggle('dim', x !== g));
    };
    const hideTip = () => { ctip.classList.remove('on'); plot.querySelectorAll('.day').forEach((x) => x.classList.remove('dim')); };
    plot.querySelectorAll('.day').forEach((g) => { g.addEventListener('pointerenter', () => showTip(g)); g.addEventListener('focus', () => showTip(g)); g.addEventListener('blur', hideTip); });
    plot.addEventListener('pointerleave', hideTip);
  }

  // Milestones: short cards in a row
  $('#timeline').innerHTML = (H.timeline || []).map((t, k) => `<div class="ms-card reveal" style="--k:${k}"><i>${icon(t.i)}</i><time>${esc(t.date.slice(0, 6))}</time><b>${esc(t.short)}</b><p>${esc(t.text)}</p></div>`).join('');

  // Nav chips, highlighted while their section is on screen
  const sections = [...D.groups.map((g) => ({ id: g.id, label: g.nav, short: g.short || g.nav })), { id: 'design', label: 'Design', short: 'Design' }, { id: 'plattform', label: 'Plattform', short: 'Plattform' }, { id: 'arbeitsweise', label: 'Arbeitsweise', short: 'Arbeit' }];
  $('#nav').innerHTML = sections.map((s) => `<a href="#${s.id}" data-id="${s.id}" data-short="${esc(s.short)}">${esc(s.label)}</a>`).join('');
  const nav = $('#nav');
  const chips = new Map([...document.querySelectorAll('#nav a')].map((a) => [a.dataset.id, a]));
  let closing = false;
  const spy = new IntersectionObserver((entries) => {
    for (const e of entries) {
      if (!e.isIntersecting) continue;
      chips.forEach((a) => a.classList.remove('on'));
      const on = chips.get(e.target.id);
      $('#menu-cur').textContent = on ? on.dataset.short : '';
      if (closing) { $('#menu-cur').textContent = ''; continue; }
      if (on) { on.classList.add('on'); nav.scrollTo({ left: on.offsetLeft - 16, behavior: still ? 'auto' : 'smooth' }); }
    }
  }, { rootMargin: '-22% 0px -77% 0px' });
  sections.forEach((s) => { const el = document.getElementById(s.id); if (el) spy.observe(el); });
  ['#hero', '#film', '#neu', '#ende'].forEach((q) => spy.observe($(q))); // above the areas nothing is marked
  // on tall screens the closing never reaches that line, so it counts once most of it is in view
  new IntersectionObserver(([e]) => {
    closing = e.isIntersecting && e.intersectionRatio >= 0.55;
    if (closing) { chips.forEach((a) => a.classList.remove('on')); $('#menu-cur').textContent = ''; return; }
    if (e.boundingClientRect.top > 0) { const a = chips.get('arbeitsweise'), r = document.getElementById('arbeitsweise').getBoundingClientRect(), y = innerHeight * 0.225; if (r.top <= y && r.bottom > y) { a.classList.add('on'); $('#menu-cur').textContent = a.dataset.short; } }
  }, { threshold: 0.6 }).observe($('#ende'));

  // Reveal on scroll
  const rev = new IntersectionObserver((entries) => entries.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); rev.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px' });
  document.querySelectorAll('.reveal').forEach((el) => rev.observe(el));

  // Rows that scroll sideways take the keyboard, but only while they do scroll
  const rows = [['#arch .board', 'Architektur, seitlich blättern'], ['#timeline', 'Meilensteine, seitlich blättern']].map(([q, l]) => [$(q), l]).filter(([el]) => el);
  const reach = () => rows.forEach(([el, l]) => { const on = el.scrollWidth > el.clientWidth + 1; if (on) { el.tabIndex = 0; el.setAttribute('role', 'group'); el.setAttribute('aria-label', l); } else ['tabindex', 'role', 'aria-label'].forEach((n) => el.removeAttribute(n)); });
  new ResizeObserver(reach).observe(document.body);

  // Views: click a tab, or let them advance on their own while the app is on screen
  const DWELL = 6500;
  document.querySelectorAll('.app.has-views').forEach((app) => {
    const tabs = [...app.querySelectorAll('.views button')];
    let at = 0, timer = 0, dusk = 0, seen = false, held = false;
    const go = (k) => {
      at = (k + tabs.length) % tabs.length;
      tabs.forEach((t, j) => { t.classList.toggle('on', j === at); t.setAttribute('aria-selected', String(j === at)); t.tabIndex = j === at ? 0 : -1; });
      app.querySelectorAll('.caption p').forEach((p) => p.classList.toggle('on', Number(p.dataset.v) === at));
      // a device without a shot for this view keeps showing its last one
      const load = (k) => app.querySelectorAll(`img[data-v="${(k + tabs.length) % tabs.length}"][data-src]`).forEach((im) => { im.src = im.dataset.src; im.removeAttribute('data-src'); });
      load(at); load(at + 1);
      app.querySelectorAll('img[data-thumb]').forEach((im) => { im.src = im.dataset.thumb; im.removeAttribute('data-thumb'); });
      app.querySelectorAll('.screen').forEach((sc) => {
        if (!sc.querySelector(`img[data-v="${at}"]`)) return;
        sc.querySelectorAll('img').forEach((im) => im.classList.toggle('on', Number(im.dataset.v) === at));
        const kind = sc.parentElement.classList.contains('ph') ? 'phone' : 'tablet';
        sc.classList.toggle('bar-light', !!byId[app.id].views[at].light?.includes(kind)); // white clock over a dark picture
        sc.classList.toggle('veil', !!byId[app.id].views[at].veil?.includes(kind)); // a pale strip under the clock where the picture is busy
      });
      app.style.setProperty('--dwell', `${DWELL}ms`);
      tabs[at].querySelector('.bar').getAnimations?.().forEach((x) => { x.cancel(); x.play(); });
    };
    // Light and dark: one circle from the lamp runs over all devices and the stage at once
    const lamp = $('.lamp', app);
    let night = false;
    const setNight = (on) => {
      if (!lamp || night === on) return;
      night = on;
      if (on && at !== 0) go(0);
      app.querySelectorAll('img[data-dark]').forEach((im) => { im.src = im.dataset.dark; im.removeAttribute('data-dark'); });
      lamp.setAttribute('aria-pressed', String(on)); app.classList.toggle('night', on);
      Promise.all([...app.querySelectorAll('.dk img')].map((im) => im.decode().catch(() => {}))).then(() => {
        const t = $('.trio', app).getBoundingClientRect();
        app.querySelectorAll('.dk').forEach((d) => {
          const [x, y] = centre(lamp, d), full = `circle(${(Math.hypot(t.width, t.height) * 1.15).toFixed(0)}px at ${x.toFixed(0)}px ${y.toFixed(0)}px)`, none = `circle(0px at ${x.toFixed(0)}px ${y.toFixed(0)}px)`;
          const from = getComputedStyle(d).clipPath;
          d.getAnimations().forEach((n) => n.cancel());
          d.style.clipPath = night ? 'none' : 'circle(0)';
          if (!calm) d.animate([{ clipPath: from.startsWith('circle') && !from.startsWith('circle(0') ? from : night ? none : full }, { clipPath: night ? full : none }], { duration: 1000, easing: 'cubic-bezier(.45, .05, .25, 1)' });
        });
      });
    };
    lamp?.addEventListener('click', (e) => { e.stopPropagation(); const on = !night; pick(0); setNight(on); });
    const live = () => seen && app.classList.contains('on');
    const tick = () => { clearTimeout(timer); app.classList.toggle('playing', live() && !held && !still); if (live() && !held && !still) timer = setTimeout(() => { setNight(false); go(at + 1); tick(); }, DWELL); clearTimeout(dusk); if (live() && !held && !still && at === 0) dusk = setTimeout(() => { if (live() && !held && at === 0) setNight(true); }, DWELL * 0.42); };
    app.addEventListener('rewind', () => { setNight(false); go(0); });
    app.addEventListener('shown', () => { setNight(false); go(0); tick(); });
    const pick = (j) => { $('.caption', app).setAttribute('aria-live', 'polite'); held = true; app.classList.add('held'); app.classList.remove('playing'); clearTimeout(timer); clearTimeout(dusk); if (j) setNight(false); go(j); };
    tabs.forEach((t, j) => {
      t.addEventListener('click', () => pick(j));
      t.addEventListener('keydown', (e) => {
        const to = { ArrowRight: j + 1, ArrowLeft: j - 1, Home: 0, End: tabs.length - 1 }[e.key];
        if (to === undefined) return;
        e.preventDefault();
        pick((to + tabs.length) % tabs.length);
        tabs[at].focus();
      });
    });
    // preload the next view once the app comes near
    new IntersectionObserver(([e], o) => { if (!e.isIntersecting) return; o.disconnect(); if (app.classList.contains('on')) go(at); else setTimeout(() => warm(app), 700); }, { rootMargin: '400px 0px' }).observe(app.closest('.explorer') || app);
    // it plays only while the devices themselves are well in view
    new IntersectionObserver(([e]) => { seen = e.isIntersecting; tick(); }, { threshold: 0.6 }).observe($('.trio', app));
  });

  // Explorer: a tab shows its app; arrows move between apps
  const showApp = (ex, id) => {
    swapApp(ex, id);
  };
  // The first pictures of an app, and the moment they are ready to be shown
  const warm = (app) => { const im = [...app.querySelectorAll('.screen > img.on')]; im.forEach((i) => { if (i.dataset.src) { i.src = i.dataset.src; i.removeAttribute('data-src'); } }); return Promise.race([Promise.all(im.map((i) => i.decode().catch(() => {}))), new Promise((r) => setTimeout(r, 900))]); };
  const swapApp = (ex, id) => {
    // the devices come in from the side the visitor is heading to
    const order = [...ex.querySelectorAll('.panels > .app')], was = order.findIndex((a) => a.classList.contains('on')), will = order.findIndex((a) => a.id === id);
    ex.style.setProperty('--dir', will < was ? -1 : 1);
    ex.querySelectorAll('.picker button').forEach((b) => { const on = b.dataset.app === id; b.classList.toggle('on', on); b.setAttribute('aria-selected', String(on)); b.tabIndex = on ? 0 : -1; if (on) b.parentElement.scrollTo({ left: b.offsetLeft - 20, behavior: still ? 'auto' : 'smooth' }); });
    const next = order[will], turn = (ex.turn = (ex.turn || 0) + 1);
    if (!next || will === was) { syncNav(ex); return; }
    next.dispatchEvent(new Event('rewind'));
    const swap = () => {
      if (turn !== ex.turn) return; // another app was chosen meanwhile
      order.forEach((a) => {
        a.classList.remove('leaving');
        if (a !== next && a.classList.contains('on')) { a.classList.remove('on'); if (!still) { a.classList.add('leaving'); setTimeout(() => a.classList.remove('leaving'), 260); } }
      });
      next.classList.add('on'); next.dispatchEvent(new Event('shown'));
    };
    if ([...next.querySelectorAll('.screen > img.on')].every((i) => !i.dataset.src && i.complete)) swap(); else warm(next).then(swap);
    syncNav(ex);
  };
  const syncNav = (ex) => {
    const btns = [...ex.querySelectorAll('.picker button')];
    if (!btns.length) return;
    const i = btns.findIndex((b) => b.classList.contains('on'));
    $('.ex-count', ex).textContent = `${i + 1} / ${btns.length}`;
    const nb = btns[(i + 1) % btns.length];
    const next = $('.ex-next', ex);
    next.style.setProperty('--c', nb.style.getPropertyValue('--c'));
    $('i', next).innerHTML = nb.querySelector('i').innerHTML;
    $('b', next).textContent = nb.querySelector('b').textContent;
  };
  document.querySelectorAll('.explorer').forEach((ex) => {
    const btns = [...ex.querySelectorAll('.picker button')];
    if (!btns.length) return;
    syncNav(ex);
    ex.querySelectorAll('[data-step]').forEach((st) => st.addEventListener('click', () => {
      const i = btns.findIndex((b) => b.classList.contains('on'));
      const t = btns[(i + Number(st.dataset.step) + btns.length) % btns.length];
      showApp(ex, t.dataset.app);
      if (st.classList.contains('ex-next')) ex.scrollIntoView({ behavior: still ? 'auto' : 'smooth', block: 'start' });
    }));
    btns.forEach((b, j) => {
      b.tabIndex = j ? -1 : 0;
      b.addEventListener('click', () => showApp(ex, b.dataset.app));
      b.addEventListener('keydown', (e) => {
        const to = { ArrowRight: j + 1, ArrowLeft: j - 1, Home: 0, End: btns.length - 1 }[e.key];
        if (to === undefined) return;
        e.preventDefault();
        const t = btns[(to + btns.length) % btns.length];
        showApp(ex, t.dataset.app); t.focus();
      });
    });
  });
  // A link to an app (castle, marquee, address) opens it in its explorer
  const goTo = (to, smooth = true) => {
    const id = hrefOf(to);
    const el = document.getElementById(id);
    if (!el) return false;
    const ex = el.closest('.explorer');
    if (ex) showApp(ex, id);
    (ex || el).scrollIntoView({ behavior: smooth && !still ? 'smooth' : 'auto', block: 'start' });
    if (ex && smooth && !still) { ex.style.setProperty('--ac', byId[id]?.color); ex.classList.remove('arrive'); void ex.offsetWidth; ex.classList.add('arrive'); setTimeout(() => ex.classList.remove('arrive'), 2200); }
    if (ex && smooth) (ex.querySelector('.picker button.on') || ex.querySelector('.dev'))?.focus({ preventScroll: true });
    return true;
  };
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[href^="#"]');
    if (!a || a.closest('#nav')) return;
    const id = a.getAttribute('href').slice(1);
    const el = document.getElementById(id);
    if (el?.closest('.explorer')) { e.preventDefault(); goTo(id); history.replaceState(null, '', `#${id}`); }
  });
  // The browser jumps to the address by itself, sometimes only after loading: place it again
  if (location.hash.length > 1) { const land = () => goTo(location.hash.slice(1), false); requestAnimationFrame(land); addEventListener('load', () => setTimeout(land, 60), { once: true }); }
  addEventListener('hashchange', () => { if (location.hash.length > 1) goTo(location.hash.slice(1)); });
  document.querySelectorAll('.more').forEach((b) => b.addEventListener('click', () => { const on = b.getAttribute('aria-expanded') !== 'true'; b.setAttribute('aria-expanded', String(on)); b.closest('.app').classList.toggle('open', on); }));

  // Phone menu: the section list opens under the bar
  const menuBtn = $('.menu-btn');
  menuBtn.addEventListener('click', () => { const open = !top.classList.contains('open'); top.classList.toggle('open', open); menuBtn.setAttribute('aria-expanded', String(open)); });
  const closeMenu = () => { top.classList.remove('open'); menuBtn.setAttribute('aria-expanded', 'false'); };
  $('#nav').addEventListener('click', closeMenu);
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && top.classList.contains('open')) { closeMenu(); menuBtn.focus(); } });
  document.addEventListener('pointerdown', (e) => { if (top.classList.contains('open') && !top.contains(e.target)) closeMenu(); });

  // Scroll effects in one frame: progress bar, the devices drifting apart in depth
  const bar = $('.progress');
  let fxTick = false, room = 1;
  const near = new Set(); // the stages on screen; only they move
  const depth = new IntersectionObserver((es) => es.forEach((e) => (e.isIntersecting ? near.add(e.target) : near.delete(e.target))));
  if (!still) document.querySelectorAll('.app .trio').forEach((t) => { t.devs = [...t.querySelectorAll('.dev')]; depth.observe(t); });
  const fx = () => {
    bar.style.transform = `scaleX(${Math.min(1, scrollY / room).toFixed(4)})`;
    const live = [...near].filter((t) => t.closest('.app').classList.contains('on')).map((t) => [t, t.getBoundingClientRect()]); // read first, then write
    live.forEach(([t, r]) => {
      const p = (r.top + r.height / 2 - innerHeight / 2) / innerHeight; // -0.5 … 0.5 around the middle
      t.devs.forEach((d) => d.style.setProperty('--dy', `${(p * 40).toFixed(1)}px`));
    });
    fxTick = false;
  };
  new ResizeObserver(() => { room = Math.max(1, document.documentElement.scrollHeight - innerHeight); }).observe(document.body);
  addEventListener('scroll', () => { if (!fxTick) { fxTick = true; requestAnimationFrame(fx); } }, { passive: true });
  fx();

  // The picker's highlight slides to the chosen app
  document.querySelectorAll('.picker').forEach((pk) => {
    const pill = document.createElement('span');
    pill.className = 'pill';
    pk.prepend(pill);
    const place = () => { const on = pk.querySelector('button.on'); if (on) { pill.style.setProperty('--c', on.style.getPropertyValue('--c')); pill.style.width = `${on.offsetWidth}px`; pill.style.height = `${on.offsetHeight}px`; pill.style.top = `${on.offsetTop}px`; pill.style.transform = `translateX(${on.offsetLeft}px)`; } };
    new MutationObserver(place).observe(pk, { subtree: true, attributes: true, attributeFilter: ['class'] });
    addEventListener('resize', place);
    requestAnimationFrame(place);
  });


  // The big stages. p runs from 0 to 1 while the stage is pinned.
  const scenes = [...document.querySelectorAll('[data-scene]')];
  const between = (a, b, k) => a + (b - a) * k, unit = (k) => Math.min(1, Math.max(0, k)), soft = (k) => k * k * (3 - 2 * k);
  // free: where it matches, the scene scrolls past like everything else and plays by itself once
  const pinned = (el, draw, ms) => {
    const pin = $('.big-pin', el), steps = [...el.querySelectorAll('.big-steps p')], prog = $('.big-prog i', el);
    let at = -1, raf = 0, on = false, began = 0;
    const free = matchMedia('(max-width: 960px), (hover: none)');
    const goal = () => unit((parseFloat(getComputedStyle(pin).top) - el.getBoundingClientRect().top) / Math.max(1, el.offsetHeight - pin.offsetHeight));
    const frame = () => {
      raf = 0;
      const own = free.matches, was = at, to = own ? (began ? unit((performance.now() - began) / ms) : 0) : goal();
      at = own || at < 0 || Math.abs(to - at) < 0.0008 ? to : at + (to - at) * 0.22; // glide after the finger
      if (at !== was) { draw(at); if (prog) prog.style.transform = `scaleX(${at.toFixed(4)})`; const s = Math.min(steps.length - 1, Math.floor(at * steps.length * 1.02)); steps.forEach((p, k) => p.classList.toggle('on', k === s)); }
      if ((at !== to || (own && began && at < 1)) && on) raf = requestAnimationFrame(frame);
    };
    const ask = () => { if (!raf) raf = requestAnimationFrame(frame); };
    if (still) { steps.forEach((p) => p.classList.add('on')); draw(null); return () => draw(null); }
    new IntersectionObserver(([e]) => { on = e.isIntersecting; if (on) ask(); }).observe(el);
    addEventListener('scroll', () => { if (on) ask(); }, { passive: true });
    new IntersectionObserver(([e], o) => { if (e.isIntersecting && free.matches) { o.disconnect(); began = performance.now(); ask(); } }, { threshold: 0.6 }).observe(pin);
    free.addEventListener('change', ask);
    return () => { draw(at < 0 ? 0 : at); ask(); };
  };
  const soon = (el, fn) => new IntersectionObserver(([e], o) => { if (e.isIntersecting) { o.disconnect(); fn(); } }, { rootMargin: '1400px 0px' }).observe(el);

  // The house: sixty pictures of the app's own 3D model, one per step of the way
  const haus = scenes.find((s) => s.dataset.scene === 'haus');
  if (haus) {
    const cv = $('canvas', haus), g = cv.getContext('2d'), N = 60;
    let kind = '', pics = [], p = 0;
    const paint = (k) => {
      if (k !== undefined) p = k ?? 1;
      const want = Math.round(p * (N - 1));
      let im = null;
      for (let d = 0; d < N && !im; d++) im = [pics[want - d], pics[want + d]].find((x) => x?.ready); // the nearest one that is there
      if (!im) return;
      const w = cv.width, h = cv.height, s = Math.max(w / im.naturalWidth, h / im.naturalHeight), dw = im.naturalWidth * s, dh = im.naturalHeight * s;
      g.drawImage(im, (w - dw) * (kind === 'quer' ? 0.66 : 0.5), (h - dh) * (kind === 'quer' ? 0.5 : 0.62), dw, dh);
    };
    const size = () => {
      const r = cv.getBoundingClientRect(), k = Math.min(devicePixelRatio || 1, 2, 1440 / r.width);
      cv.width = Math.round(r.width * k); cv.height = Math.round(r.height * k); g.imageSmoothingQuality = 'high';
      const now = r.width / r.height < 1.05 ? 'hoch' : 'quer';
      if (now !== kind) { kind = now; load(); }
    };
    const load = () => {
      const mine = kind; pics = [];
      const order = still ? [N - 1] : [...Array(N).keys()].sort((a, b) => (a % 8 ? (a % 4 ? (a % 2 ? 3 : 2) : 1) : 0) - (b % 8 ? (b % 4 ? (b % 2 ? 3 : 2) : 1) : 0) || a - b);
      const next = () => { const k = order.shift(); if (k === undefined || mine !== kind) return; const im = new Image(); pics[k] = im; im.onload = () => { im.ready = true; if (mine === kind) paint(); next(); }; im.onerror = next; im.src = `scenes/haus-${mine}/${String(k).padStart(2, '0')}.webp`; };
      for (let k = 0; k < 6; k++) next();
    };
    const again = pinned(haus, paint, 9000);
    soon(haus, () => { size(); again(); new ResizeObserver(() => { size(); again(); }).observe(cv); });
  }

  // The money picture: starts on the card with the stairs, ends with the whole device
  const geld = scenes.find((s) => s.dataset.scene === 'geld');
  if (geld) {
    const stage = $('.big-stage', geld);
    // where the card with the stairs lies in each picture: x, y, width, height
    const SPOT = { win: [288 / 1440, 187 / 900, 552 / 1440, 507 / 900], ph: [20 / 393, 375 / 852, 353 / 393, 366 / 852], tab: [71 / 820, 297 / 1180, 678 / 820, 505 / 1180] };
    const draw = (p) => {
      const win = $('.big-win', geld), tab = $('.big-tab', geld), dev = [win, tab].find((x) => x.offsetWidth) || $('.big-ph', geld), pic = $('img', dev);
      const e = p === null ? 1 : soft(unit((p - 0.12) / 0.62)), [x, y, w, h] = SPOT[dev === win ? 'win' : dev === tab ? 'tab' : 'ph'];
      const px = dev.offsetLeft + pic.offsetLeft + (dev === win ? 0 : pic.offsetParent.offsetLeft), py = dev.offsetTop + pic.offsetTop + (dev === win ? 0 : pic.offsetParent.offsetTop);
      const cx = px + (x + w / 2) * pic.offsetWidth, cy = py + (y + h / 2) * pic.offsetHeight;
      const S = Math.min(stage.clientWidth * 0.92 / (w * pic.offsetWidth), stage.clientHeight * 0.9 / (h * pic.offsetHeight));
      const s = Math.max(1, S) ** (1 - e);
      dev.style.transformOrigin = `${(cx - dev.offsetLeft).toFixed(1)}px ${(cy - dev.offsetTop).toFixed(1)}px`;
      dev.style.transform = e === 1 ? 'none' : `translate(${((stage.clientWidth / 2 - cx) * (1 - e)).toFixed(1)}px, ${((stage.clientHeight / 2 - cy) * (1 - e)).toFixed(1)}px) scale(${s.toFixed(4)})`;
    };
    const again = pinned(geld, draw, 4600);
    soon(geld, () => { geld.querySelectorAll('img[data-src]').forEach((im) => { if (!im.closest('.big-win, .big-tab, .big-ph').offsetWidth) return; im.src = im.dataset.src; im.removeAttribute('data-src'); }); again(); });
    new ResizeObserver(() => { geld.querySelectorAll('img[data-src]').forEach((im) => { if (im.closest('.big-win, .big-tab, .big-ph').offsetWidth && geld.querySelector('img[src]')) { im.src = im.dataset.src; im.removeAttribute('data-src'); } }); again(); }).observe(stage);
  }

  // The party: a tap sends a rocket to that spot, it bursts as a ball, ring, heart or flower
  const fest = scenes.find((s) => s.dataset.scene === 'fest');
  if (fest) {
    const pin = $('.big-pin', fest), cv = $('canvas', fest), g = cv.getContext('2d'), glow = $('.big-glow', fest);
    const COL = [[255, 207, 112], [122, 226, 255], [255, 132, 168], [178, 150, 255], [140, 240, 170], [255, 168, 92]];
    const SHAPE = {
      ball: (t, k) => { const q = Math.sqrt((k * 0.7549) % 1); return [Math.cos(k * 2.39996) * q, Math.sin(k * 2.39996) * q]; },
      ring: (t) => [Math.cos(t), Math.sin(t)],
      heart: (t) => [Math.sin(t) ** 3, -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) / 16],
      flower: (t) => { const q = 0.62 + 0.38 * Math.abs(Math.cos(t * 2.5)); return [Math.cos(t) * q, Math.sin(t) * q]; },
    };
    let W = 0, H = 0, k = 1, bits = [], rockets = [], raf = 0, last = 0, n = 0, seen = false, auto = 0, mine = 0;
    const size = () => { W = pin.clientWidth; H = pin.clientHeight; k = Math.min(devicePixelRatio || 1, 2, Math.sqrt(1.5e6 / (W * H))); cv.width = W * k; cv.height = H * k; };
    // one soft spark per colour, drawn once
    const sparks = new Map();
    const spark = (c) => {
      if (!sparks.has(c)) { const s = document.createElement('canvas'), q = s.getContext('2d'); s.width = s.height = 32; const f = q.createRadialGradient(16, 16, 0, 16, 16, 16), t = c.map((v) => (v + 255) >> 1).join(' '); f.addColorStop(0, '#fff'); f.addColorStop(0.3, `rgb(${t})`); f.addColorStop(0.42, `rgb(${c.join(' ')} / 34%)`); f.addColorStop(1, `rgb(${c.join(' ')} / 0%)`); q.fillStyle = f; q.fillRect(0, 0, 32, 32); sparks.set(c, s); }
      return sparks.get(c);
    };
    const burst = (r) => {
      const c = COL[n % COL.length], c2 = COL[(n + 2) % COL.length], kind = ['ball', 'heart', 'ring', 'flower'][n % 4], M = kind === 'ball' ? 130 : 84, R = Math.min(W, H) * (W > 760 ? 0.19 : 0.24) * (0.8 + rnd() * 0.45);
      n += 1;
      for (let i = 0; i < M; i++) { const [x, y] = SHAPE[kind](i / M * Math.PI * 2, i); bits.push({ x: r.x, y: r.y, dx: x * R, dy: y * R, t: 0, life: 1.5 + rnd() * 0.5, c, s: 1.7 + rnd() * 1.1 }); }
      if (kind !== 'ball') for (let i = 0; i < 34; i++) { const [x, y] = SHAPE.ball(i, i); bits.push({ x: r.x, y: r.y, dx: x * R * 0.4, dy: y * R * 0.4, t: 0, life: 1.1, c: c2, s: 1.6 }); }
      glow.style.background = `radial-gradient(60% 46% at ${(r.x / W * 100).toFixed(0)}% 78%, rgb(${c.join(' ')} / 60%), transparent)`;
      glow.animate([{ opacity: 0 }, { opacity: 1, offset: 0.12 }, { opacity: 0 }], { duration: 1700, easing: 'ease-out' });
    };
    const frame = (now) => {
      const dt = Math.min(0.04, (now - last) / 1000 || 0.016); last = now;
      g.setTransform(k, 0, 0, k, 0, 0); g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, W, H); g.globalCompositeOperation = 'lighter';
      rockets = rockets.filter((r) => {
        r.t += dt / r.d; const q = 1 - (1 - Math.min(1, r.t)) ** 2, x = between(r.x0, r.x, q), y = between(r.y0, r.y, q);
        r.trail.push([x + (rnd() - 0.5) * 3, y]); if (r.trail.length > 16) r.trail.shift();
        r.trail.forEach(([a, b], i) => { g.fillStyle = `rgb(255 226 170 / ${(i / 16 * 0.9).toFixed(2)})`; g.beginPath(); g.arc(a, b, 0.6 + i / 9, 0, 7); g.fill(); });
        if (r.t >= 1) { burst(r); return false; }
        return true;
      });
      bits = bits.filter((b) => {
        b.t += dt; const u = b.t / b.life; if (u >= 1) return false;
        const e = 1 - (1 - Math.min(1, b.t / 0.95)) ** 3, x = b.x + b.dx * e, y = b.y + b.dy * e + 34 * b.t * b.t, a = u < 0.55 ? 1 : (1 - u) / 0.45;
        const z = b.s * 3.1; g.globalAlpha = a * (0.72 + rnd() * 0.28); g.drawImage(spark(b.c), x - z, y - z, z * 2, z * 2);
        return true;
      });
      g.globalAlpha = 1;
      if (rockets.length || bits.length) raf = requestAnimationFrame(frame); else { raf = 0; g.clearRect(0, 0, W, H); }
    };
    const fire = (x, y) => {
      if (rockets.length + bits.length / 100 > 9) return;
      const x0 = W / 2 + (rnd() - 0.5) * Math.min(260, W * 0.5);
      rockets.push({ x, y, x0, y0: H * 0.7, t: 0, d: 0.75, trail: [] });
      if (!raf) { last = performance.now(); raf = requestAnimationFrame(frame); }
    };
    const spot = () => (W > 960 ? [W * (0.58 + rnd() * 0.32), H * (0.2 + rnd() * 0.22)] : [W * (0.24 + rnd() * 0.52), H * (0.47 + rnd() * 0.07)]); // clear of the text
    size(); new ResizeObserver(size).observe(pin);
    pin.addEventListener('click', (e) => {
      mine = Date.now();
      if (e.target.closest('.big-fire')) { for (let i = 0; i < 3; i++) setTimeout(() => fire(...spot()), i * 170); return; }
      const r = pin.getBoundingClientRect(); fire(e.clientX - r.left, Math.min(e.clientY - r.top, H * 0.62));
    });
    // on its own while nobody taps
    new IntersectionObserver(([e]) => { seen = e.isIntersecting; clearInterval(auto); if (seen && !still) { [0, 260, 620].forEach((ms) => setTimeout(() => fire(...spot()), ms)); auto = setInterval(() => { if (!document.hidden && Date.now() - mine > 4000) fire(...spot()); }, 950); } }, { threshold: 0.35 }).observe(pin);
  }

  // The end: the castle once more, at night. Copied only when the visitor gets near.
  const ende = $('#ende');
  if (ende) soon(ende, () => { $('.castle', ende).innerHTML = $('#castle').innerHTML; ende.querySelectorAll('.peek').forEach((x) => x.remove()); $('.stars', ende).innerHTML = $('#stars').innerHTML; });

  // Animations rest while their section is off screen (CSS .off), SMIL too
  document.querySelectorAll('#plattform, #arbeitsweise').forEach((sec) => new IntersectionObserver(([e]) => sec.classList.toggle('off', !e.isIntersecting)).observe(sec));
  const loopSvg = $('#loop .loop > svg');
  if (loopSvg) { if (still) loopSvg.pauseAnimations(); new IntersectionObserver(([e]) => (e.isIntersecting && !still ? loopSvg.unpauseAnimations() : loopSvg.pauseAnimations())).observe(loopSvg); }

  // Every counting figure starts out formatted (2'382), also when it never animates
  const fmtAll = new Intl.NumberFormat('de-CH');
  document.querySelectorAll('[data-n]').forEach((el) => { const n = Number(el.dataset.n); if (Number.isFinite(n)) el.textContent = fmtAll.format(n); });

  // Lightbox
  const box = $('#lightbox');
  let at = 0, inDark = false; // opened from devices in the dark: their dark picture
  const show = (i) => {
    at = (i + gallery.length) % gallery.length;
    const g = gallery[at], s = inDark && g.dark ? { ...g, src: g.dark, light: true, veil: false } : g;
    const framed = s.kind === 'phone' || s.kind === 'tablet', pic = $('.lb-pic', box);
    box.classList.toggle('framed', framed); box.classList.toggle('tablet', s.kind === 'tablet');
    pic.classList.toggle('bar-light', !!s.light); pic.classList.toggle('veil', !!s.veil);
    pic.querySelectorAll('.os').forEach((o) => o.remove());
    if (framed) pic.insertAdjacentHTML('beforeend', osBar(s.kind));
    $('img', box).src = s.src; $('img', box).alt = ''; $('figcaption', box).textContent = s.cap;
  };
  const open = (el) => { inDark = !!el.closest('.app.night'); show(Number(el.dataset.i)); box.showModal(); };
  document.addEventListener('click', (e) => {
    const dev = e.target.closest('.dev');
    const el = dev ? dev.querySelector('.screen > img.on') : e.target.closest('[data-i]');
    if (el?.dataset.i) open(el);
  });
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    const dev = e.target.closest?.('.dev');
    if (!dev) return;
    e.preventDefault();
    const el = dev.querySelector('img.on');
    if (el) open(el);
  });
  $('.close', box).onclick = () => box.close();
  $('.prev', box).onclick = () => show(at - 1);
  $('.next', box).onclick = () => show(at + 1);
  // Anywhere beside the picture, its text and the buttons closes
  box.addEventListener('click', (e) => { if (!e.target.closest('.lb-pic, figcaption, button')) box.close(); });
  box.addEventListener('keydown', (e) => { if (e.key === 'ArrowLeft') show(at - 1); if (e.key === 'ArrowRight') show(at + 1); });
})();
