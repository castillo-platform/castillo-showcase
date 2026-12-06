/* Selbst gezeichnete Inhalte: erfundene Marken, Dokumentvorschauen, Rezept- und Artikelbilder.
   Alles flache Formen als SVG, keine Fotos, keine fremden Marken. Farben hier sind Inhalt,
   nicht System: deshalb rohe Werte erlaubt. */
const Art = (() => {
  /* ---------- Erfundene Marken (App-Icon-Stil) ---------- */
  const MARKS = {
    linden: { bg: '#1f6b4a', name: 'Lindenbank', g: '<path d="M12 19.5c-4.5-2.2-7-5.2-7-8.6C5 8 7 6 9.4 6c1.2 0 2 .5 2.6 1.3C12.6 6.5 13.4 6 14.6 6 17 6 19 8 19 10.9c0 3.4-2.5 6.4-7 8.6z" fill="#fff"/><path d="M12 8.5v11" stroke="#1f6b4a" stroke-width="1.4"/>' },
    kranich: { bg: '#0f6f86', name: 'Kranich Direkt', g: '<path d="M4.5 15.5 11 9l3 3 5.5-5.5" stroke="#fff" stroke-width="2.4" fill="none" stroke-linecap="round" stroke-linejoin="round"/><circle cx="19" cy="6.5" r="1.6" fill="#ffd166"/>' },
    polaris: { bg: '#22305e', name: 'Polaris Card', g: '<path d="M12 4.5 13.6 10.4 19.5 12 13.6 13.6 12 19.5 10.4 13.6 4.5 12 10.4 10.4z" fill="#fff"/>' },
    ahorn: { bg: '#c98a12', name: 'Ahorn Invest', g: '<path d="M6 17.5h12M8 17.5v-4l4-6 4 6v4" stroke="#fff" stroke-width="2.2" fill="none" stroke-linejoin="round" stroke-linecap="round"/>' },
    brandt: { bg: '#4f5866', name: 'Hausverwaltung Brandt', g: '<path d="M5.5 11.5 12 6l6.5 5.5V18h-13z" fill="#fff"/><path d="M10.5 18v-3.5h3V18" fill="#4f5866"/>' },
    nordlicht: { bg: '#24527c', name: 'Nordlicht Versicherung', g: '<path d="M4.5 14c2.5-3 5-3 7.5 0s5 3 7.5 0" stroke="#7fe0c8" stroke-width="2.2" fill="none" stroke-linecap="round"/><path d="M4.5 10c2.5-3 5-3 7.5 0s5 3 7.5 0" stroke="#fff" stroke-width="2.2" fill="none" stroke-linecap="round"/>' },
    werkhaus: { bg: '#36443a', name: 'Werkhaus Nord', g: '<rect x="6" y="6" width="5" height="5" rx="1" fill="#fff"/><rect x="13" y="6" width="5" height="5" rx="1" fill="#e9c46a"/><rect x="6" y="13" width="5" height="5" rx="1" fill="#e9c46a"/><rect x="13" y="13" width="5" height="5" rx="1" fill="#fff"/>' },
    albers: { bg: '#b23a5a', name: 'Kanzlei Albers', g: '<path d="M12 5 18.5 8v1.5h-13V8zM7 10.5h2V16H7zm4 0h2V16h-2zm4 0h2V16h-2zM5.5 17h13v1.5h-13z" fill="#fff"/>' },
    talbach: { bg: '#c27c0e', name: 'Stadtwerke Talbach', g: '<path d="M13 4.5 7 13.5h4.5l-1 6 6-9h-4.5z" fill="#fff"/>' },
    finanzamt: { bg: '#4a4f57', name: 'Finanzamt Talbach', g: '<path d="M5 9.5 12 5.5l7 4z" fill="#fff"/><path d="M7 11v5.5M10.3 11v5.5M13.7 11v5.5M17 11v5.5M5.5 18.5h13" stroke="#fff" stroke-width="1.6"/>' },
    schule: { bg: '#2f7d6b', name: 'Schule am Weiher', g: '<path d="M4.5 10 12 6.5l7.5 3.5L12 13.5z" fill="#fff"/><path d="M8 12v3.5c2.5 1.6 5.5 1.6 8 0V12" stroke="#fff" stroke-width="1.6" fill="none"/>' },
    kita: { bg: '#d9653b', name: 'Kita Sonnenhof', g: '<circle cx="12" cy="12" r="3.6" fill="#fff"/><path d="M12 4.8v2M12 17.2v2M4.8 12h2M17.2 12h2M6.9 6.9l1.4 1.4M15.7 15.7l1.4 1.4M6.9 17.1l1.4-1.4M15.7 8.3l1.4-1.4" stroke="#fff" stroke-width="1.6" stroke-linecap="round"/>' },
    radhaus: { bg: '#2d6aa3', name: 'Radhaus Kessler', g: '<circle cx="8" cy="14.5" r="3" stroke="#fff" stroke-width="1.8" fill="none"/><circle cx="16" cy="14.5" r="3" stroke="#fff" stroke-width="1.8" fill="none"/><path d="M8 14.5 11 9h3.5l1.5 5.5M11 9l2 5.5" stroke="#fff" stroke-width="1.6" fill="none" stroke-linejoin="round"/>' },
    biblio: { bg: '#6b4f8a', name: 'Bibliothek Talbach', g: '<rect x="6" y="6" width="3" height="12" rx=".8" fill="#fff"/><rect x="10.5" y="6" width="3" height="12" rx=".8" fill="#fff"/><path d="m15 7 2.8-.8 2.4 11.2-2.8.8z" fill="#f2c14e"/>' },
    rundschau: { bg: '#1e2a3a', name: 'Talbacher Rundschau', g: '<text x="12" y="16.2" text-anchor="middle" font-family="Georgia, serif" font-size="11" font-weight="700" fill="#fff">TR</text>' },
    wissen: { bg: '#127475', name: 'Werkstatt Wissen', g: '<circle cx="12" cy="12" r="6" stroke="#fff" stroke-width="1.8" fill="none"/><circle cx="12" cy="12" r="2" fill="#ffd166"/>' },
    stadtblatt: { bg: '#a23b2a', name: 'Stadtblatt', g: '<path d="M6 17.5V10h3v7.5M10.5 17.5V6.5h3v11M15 17.5V12h3v5.5" fill="#fff"/>' },
    fernweh: { bg: '#2b7a9e', name: 'Fernweh Magazin', g: '<circle cx="15.5" cy="8.5" r="2.4" fill="#ffd166"/><path d="M4.5 17.5 9.5 11l3 3.5 2-2 5 5z" fill="#fff"/>' },
    code: { bg: '#3a3f4b', name: 'Code und Kaffee', g: '<path d="m9.5 8.5-3.5 3.5 3.5 3.5M14.5 8.5l3.5 3.5-3.5 3.5" stroke="#fff" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round"/>' },
  };
  function mark(id, label) {
    const m = MARKS[id];
    if (!m) return '';
    const a = label ? ` role="img" aria-label="${label}"` : ' aria-hidden="true"';
    return `<span class="cs-mark" style="--cs-mark-bg:${m.bg}"${a}><svg viewBox="0 0 24 24">${m.g}</svg></span>`;
  }

  /* ---------- Dokumentvorschau: Briefkopf mit Marke, fette Betragszeile ---------- */
  function doc(markId, { amount, lines = 4 } = {}) {
    const m = MARKS[markId] || MARKS.brandt;
    let body = '';
    for (let i = 0; i < lines; i++) body += `<rect x="12" y="${62 + i * 9}" width="${i % 3 === 2 ? 52 : 96}" height="3.5" rx="1.75" fill="#d5d8de"/>`;
    const amt = amount ? `<rect x="66" y="${66 + lines * 9}" width="42" height="7" rx="2" fill="#2b2f36"/>` : '';
    return `<svg viewBox="0 0 120 160" aria-hidden="true" preserveAspectRatio="xMidYMid slice">
      <rect width="120" height="160" fill="#fff"/>
      <rect x="12" y="12" width="16" height="16" rx="3.5" fill="${m.bg}"/>
      <rect x="33" y="14" width="46" height="5" rx="2.5" fill="#3a3f48"/>
      <rect x="33" y="23" width="30" height="3.5" rx="1.75" fill="#b7bcc5"/>
      <rect x="12" y="38" width="38" height="3" rx="1.5" fill="#c7cbd2"/>
      <rect x="12" y="44" width="30" height="3" rx="1.5" fill="#c7cbd2"/>
      <rect x="12" y="52" width="62" height="5" rx="2" fill="#5a606b"/>
      ${body}${amt}
      <rect x="12" y="140" width="96" height="1" fill="#e3e5e9"/>
      <rect x="12" y="145" width="44" height="3" rx="1.5" fill="#d5d8de"/>
    </svg>`;
  }

  /* ---------- Pseudozufall aus Text ---------- */
  function rng(str) {
    let h = 2166136261;
    for (const ch of str) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
    return () => ((h = Math.imul(h ^ (h >>> 15), 2246822507), h = Math.imul(h ^ (h >>> 13), 3266489909), (h ^= h >>> 16) >>> 0) / 4294967296);
  }

  /* ---------- Rezeptbilder: Teller von oben ---------- */
  const FOOD = {
    pasta: { cloth: '#e9d9c4', sauce: '#d4572a', top: ['#f2c14e', '#e9b23d', '#f5cf6a'], garnish: '#5c8f3a' },
    salat: { cloth: '#dfe8d8', sauce: '#9cc56b', top: ['#5c8f3a', '#79a84a', '#3f7a33'], garnish: '#d64545' },
    suppe: { cloth: '#efe1cf', sauce: '#e08a2e', top: ['#f6e7c8', '#f0d9a8'], garnish: '#4f8a3c' },
    curry: { cloth: '#f0e3cf', sauce: '#e2a32a', top: ['#fbf6ea', '#f3ead3'], garnish: '#4f8a3c' },
    brot: { cloth: '#e7ddd0', sauce: '#c98b4b', top: ['#b5733a', '#d39a5c', '#a3622c'], garnish: '#f3e6cf' },
    bowl: { cloth: '#dde6ea', sauce: '#f1e6d0', top: ['#e07a5f', '#81b29a', '#f2cc8f', '#3d405b'], garnish: '#81b29a' },
  };
  function food(kind, seed) {
    const f = FOOD[kind] || FOOD.pasta, r = rng(seed + kind);
    let bits = '';
    if (kind === 'pasta') for (let i = 0; i < 14; i++) { const a = r() * 6.28, d = r() * 26; bits += `<path d="M${80 + Math.cos(a) * d} ${60 + Math.sin(a) * d}q${8 - r() * 16} ${8 - r() * 16} ${14 - r() * 28} ${6 - r() * 12}" stroke="${f.top[i % 3]}" stroke-width="4" fill="none" stroke-linecap="round"/>`; }
    if (kind === 'salat') for (let i = 0; i < 12; i++) { const a = r() * 6.28, d = r() * 28; bits += `<ellipse cx="${80 + Math.cos(a) * d}" cy="${60 + Math.sin(a) * d}" rx="${7 + r() * 5}" ry="${4 + r() * 3}" transform="rotate(${r() * 180} ${80 + Math.cos(a) * d} ${60 + Math.sin(a) * d})" fill="${f.top[i % 3]}"/>`; }
    if (kind === 'suppe') bits += `<path d="M66 58c6-8 18-8 26 0s-6 14-12 6" stroke="${f.top[0]}" stroke-width="5" fill="none" stroke-linecap="round"/>`;
    if (kind === 'curry') bits += `<ellipse cx="96" cy="64" rx="18" ry="14" fill="${f.top[0]}"/><ellipse cx="92" cy="60" rx="6" ry="4" fill="${f.top[1]}"/>`;
    if (kind === 'brot') for (let i = 0; i < 3; i++) bits += `<rect x="${56 + i * 16}" y="${40 + (i % 2) * 6}" width="22" height="34" rx="9" fill="${f.top[i]}" transform="rotate(${-12 + i * 12} ${67 + i * 16} 57)"/>`;
    if (kind === 'bowl') for (let i = 0; i < 4; i++) { const a = i * 1.57 + 0.4; bits += `<path d="M80 60 L${80 + Math.cos(a) * 30} ${60 + Math.sin(a) * 30} A30 30 0 0 1 ${80 + Math.cos(a + 1.4) * 30} ${60 + Math.sin(a + 1.4) * 30}Z" fill="${f.top[i]}"/>`; }
    const herbs = Array.from({ length: 6 }, () => { const a = r() * 6.28, d = 8 + r() * 22; return `<circle cx="${80 + Math.cos(a) * d}" cy="${60 + Math.sin(a) * d}" r="${1.6 + r() * 1.4}" fill="${f.garnish}"/>`; }).join('');
    return `<svg viewBox="0 0 160 120" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <rect width="160" height="120" fill="${f.cloth}"/>
      <path d="M0 ${18 + r() * 10}h160M0 ${92 + r() * 10}h160" stroke="#fff" stroke-opacity=".45" stroke-width="6"/>
      <circle cx="80" cy="60" r="48" fill="#fff"/><circle cx="80" cy="60" r="48" fill="none" stroke="#000" stroke-opacity=".06"/>
      <circle cx="80" cy="60" r="38" fill="${f.sauce}"/>
      ${bits}${herbs}
      <rect x="${132 + r() * 6}" y="20" width="5" height="80" rx="2.5" fill="#c9ccd2"/>
    </svg>`;
  }

  /* ---------- Artikelbilder: flache Kompositionen ---------- */
  const SCENES = {
    hills: ['#cfe3ef', '#f2b84b', '#7fb07a', '#4f8a5b', '#2f6b4a'],
    city: ['#e9e2f3', '#f0a35e', '#6b7a99', '#4a5878', '#2f3b57'],
    sea: ['#d7ecf2', '#f6c453', '#4aa3c0', '#2f7fa0', '#1e5f7d'],
    lab: ['#eef1e6', '#e76f51', '#2a9d8f', '#264653', '#e9c46a'],
    grid: ['#e8eaf2', '#3d5a80', '#98c1d9', '#ee6c4d', '#293241'],
    field: ['#f4ead5', '#e9a03b', '#c6862c', '#8a5a2b', '#5b3a1e'],
  };
  function article(scene, seed) {
    const c = SCENES[scene] || SCENES.hills, r = rng(seed + scene);
    let fg = '';
    if (scene === 'hills' || scene === 'field') {
      fg = `<circle cx="${110 + r() * 30}" cy="${22 + r() * 10}" r="12" fill="${c[1]}"/>
        <path d="M0 62 C40 ${40 + r() * 10} 80 ${52 + r() * 8} 160 44 V90 H0Z" fill="${c[2]}"/>
        <path d="M0 74 C50 ${58 + r() * 8} 100 ${70 + r() * 6} 160 60 V90 H0Z" fill="${c[3]}"/>
        <path d="M0 84 C60 74 110 86 160 76 V90 H0Z" fill="${c[4]}"/>`;
    } else if (scene === 'city') {
      fg = `<circle cx="${30 + r() * 20}" cy="24" r="11" fill="${c[1]}"/>`;
      let x = 0;
      while (x < 160) { const w = 14 + r() * 16, h = 26 + r() * 40, col = c[2 + Math.floor(r() * 3)]; fg += `<rect x="${x}" y="${90 - h}" width="${w}" height="${h}" fill="${col}"/>`; for (let y = 90 - h + 6; y < 84; y += 9) fg += `<rect x="${x + 4}" y="${y}" width="${w - 8}" height="3" fill="#fff" fill-opacity=".35"/>`; x += w + 2; }
    } else if (scene === 'sea') {
      fg = `<circle cx="${40 + r() * 70}" cy="34" r="13" fill="${c[1]}"/>
        <rect y="52" width="160" height="38" fill="${c[2]}"/>
        <path d="M0 60q10-4 20 0t20 0 20 0 20 0 20 0 20 0 20 0 20 0" stroke="#fff" stroke-opacity=".5" stroke-width="2" fill="none"/>
        <path d="M0 72q10-4 20 0t20 0 20 0 20 0 20 0 20 0 20 0 20 0" stroke="${c[3]}" stroke-width="3" fill="none"/>
        <path d="M${60 + r() * 40} 52 l10 -22 l10 22z" fill="#fff"/><rect x="${0}" y="82" width="160" height="8" fill="${c[4]}"/>`;
    } else if (scene === 'lab') {
      fg = `<circle cx="52" cy="46" r="26" fill="${c[2]}"/><circle cx="52" cy="46" r="10" fill="${c[4]}"/>
        <circle cx="${100 + r() * 20}" cy="${30 + r() * 10}" r="9" fill="${c[1]}"/><circle cx="118" cy="66" r="14" fill="${c[3]}"/>
        <path d="M52 46 L${100 + r() * 20} 34 M52 46 L118 66" stroke="${c[3]}" stroke-width="2"/>`;
    } else {
      for (let i = 0; i < 8; i++) for (let j = 0; j < 5; j++) if (r() > 0.45) fg += `<rect x="${8 + i * 19}" y="${6 + j * 17}" width="15" height="13" rx="3" fill="${c[1 + Math.floor(r() * 4)]}"/>`;
    }
    return `<svg viewBox="0 0 160 90" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><rect width="160" height="90" fill="${c[0]}"/>${fg}</svg>`;
  }

  return { mark, doc, food, article, MARKS };
})();
