/* Farb-Engine: Akzent-Skala aus EINER Seed-Farbe (OKLCH), Rollen per WCAG-2.2-Kontrast,
   Datenfarben mit Grafik-/Text-Stufe. Läuft im Browser (global CsColor) und in Node.

   CLI (Node):
     node color.js build            schreibt accents/accent-<app>.css und tokens/data.css
     node color.js accent <app>     gibt die Akzent-CSS einer App aus
     node color.js roles "<seed>"   zeigt Rollen für eine Seed-Farbe (hex, rgb(), oklch())

   Prinzip (Radix-artig): Stufen 1–8 haben feste L-Ziele, nur Chroma und Ton kommen aus dem Seed.
   Stufe 9 ist der Seed. 10–12 sind streng monoton dunkler; 11 ist die Textstufe (Kontrast-Ziel).
   Jede Rolle ist ein Kontrasttest, kein Handwert. */
(function (root, factory) {
  const C = factory();
  if (typeof module === 'object' && module.exports) module.exports = C; else root.CsColor = C;
  if (typeof require === 'function' && typeof module === 'object' && require.main === module) C.cli(process.argv.slice(2));
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const TARGET = { text: 5.0, onAccent: 4.5, graphic: 3.0, dataText: 4.5 };
  const NEGATIVE = '#c8102e';
  const POSITIVE = '#17733a';
  const LIGHT_L = [0.988, 0.972, 0.945, 0.915, 0.88, 0.835, 0.775, 0.7];
  const LIGHT_C = [0.06, 0.12, 0.22, 0.34, 0.46, 0.6, 0.75, 0.9];

  /* ---------- Umrechnung ---------- */
  const dec = (v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
  const enc = (v) => { v = Math.min(1, Math.max(0, v)); return v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055; };

  function oklabToLinear(L, a, b) {
    const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
    const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
    const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
    return [
      4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
      -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
      -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
    ];
  }
  function linearToOklab(r, g, b) {
    const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
    const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
    const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
    return [
      0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
      1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
      0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
    ];
  }
  const toLab = ({ l, c, h }) => [l, c * Math.cos((h * Math.PI) / 180), c * Math.sin((h * Math.PI) / 180)];
  function fromLab([L, a, b]) {
    const c = Math.hypot(a, b);
    let h = (Math.atan2(b, a) * 180) / Math.PI;
    if (h < 0) h += 360;
    return { l: L, c, h: c < 1e-4 ? 0 : h };
  }
  const inGamut = (rgb) => rgb.every((v) => v >= -1e-5 && v <= 1 + 1e-5);

  /* Chroma senken, bis die Farbe in sRGB liegt */
  function clamp({ l, c, h }) {
    l = Math.min(1, Math.max(0, l));
    const ok = (cc) => inGamut(oklabToLinear(...toLab({ l, c: cc, h })));
    if (ok(c)) return { l, c, h };
    let lo = 0, hi = c;
    for (let i = 0; i < 24; i++) { const mid = (lo + hi) / 2; if (ok(mid)) lo = mid; else hi = mid; }
    return { l, c: lo, h };
  }
  function hex(o) {
    const k = clamp(o);
    return '#' + oklabToLinear(...toLab(k)).map((v) => Math.round(enc(v) * 255).toString(16).padStart(2, '0')).join('');
  }

  /* ---------- Parser: hex, rgb(), oklch(); alles andere wirft ---------- */
  function parse(input) {
    if (input && typeof input === 'object' && 'l' in input) return check({ ...input });
    const s = String(input).trim().toLowerCase();
    let m;
    if ((m = s.match(/^#([0-9a-f]{3}|[0-9a-f]{6})$/))) {
      let x = m[1];
      if (x.length === 3) x = x.split('').map((ch) => ch + ch).join('');
      const rgb = [0, 2, 4].map((i) => parseInt(x.slice(i, i + 2), 16) / 255);
      return fromLab(linearToOklab(...rgb.map(dec)));
    }
    if ((m = s.match(/^rgba?\(\s*([\d.]+)[\s,]+([\d.]+)[\s,]+([\d.]+)\s*(?:[,/]\s*[\d.%]+\s*)?\)$/))) {
      const rgb = m.slice(1, 4).map(Number);
      if (rgb.some((v) => !Number.isFinite(v) || v < 0 || v > 255)) throw new Error('rgb() ausserhalb 0–255: ' + input);
      return fromLab(linearToOklab(...rgb.map((v) => dec(v / 255))));
    }
    if ((m = s.match(/^oklch\(\s*([\d.]+)(%?)\s+([\d.]+)\s+([\d.]+)(?:deg)?\s*(?:\/\s*[\d.%]+\s*)?\)$/))) {
      let l = Number(m[1]); if (m[2]) l /= 100;
      return check({ l, c: Number(m[3]), h: Number(m[4]) % 360 });
    }
    throw new Error('Farbe nicht lesbar: ' + input);
  }
  function check(o) {
    if (![o.l, o.c, o.h].every(Number.isFinite)) throw new Error('Farbe enthält NaN');
    if (o.l < 0 || o.l > 1 || o.c < 0 || o.c > 0.5) throw new Error('Farbe ausserhalb des Bereichs');
    return o;
  }
  const oklchString = (o) => `oklch(${o.l.toFixed(3)} ${o.c.toFixed(3)} ${o.h.toFixed(1)})`;

  /* ---------- Kontrast ---------- */
  function luminance(hx) {
    const x = hx.replace('#', '');
    const [r, g, b] = [0, 2, 4].map((i) => dec(parseInt(x.slice(i, i + 2), 16) / 255));
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  }
  function contrast(a, b) {
    const [x, y] = [luminance(a), luminance(b)].sort((p, q) => q - p);
    return (x + 0.05) / (y + 0.05);
  }
  const minContrast = (hx, grounds) => Math.min(...grounds.map((g) => contrast(hx, g)));
  function deltaE(a, b) {
    const A = toLab(typeof a === 'string' ? parse(a) : a), Bb = toLab(typeof b === 'string' ? parse(b) : b);
    return Math.hypot(A[0] - Bb[0], A[1] - Bb[1], A[2] - Bb[2]);
  }
  /* L absenken, bis Kontrast-Ziel gegen alle Gründe erreicht ist */
  function darkenTo(o, target, grounds, maxL = 1) {
    let l = Math.min(o.l, maxL);
    for (; l > 0.05; l -= 0.004) { const hx = hex({ ...o, l }); if (minContrast(hx, grounds) >= target) return { ...clamp({ ...o, l }), hex: hx }; }
    return { ...o, l: 0.05, hex: hex({ ...o, l: 0.05 }) };
  }
  /* Gelb (h 80–115) driftet am dunklen Ende Richtung Orange, damit es nicht oliv wird */
  const darkHue = (h) => (h >= 80 && h <= 115 ? h - (h - 74) * 0.55 : h);

  /* ---------- Skala ---------- */
  /* Hue-Shift (Googles „Energy“, Runde 9 Phase C): helle Stufen werden nicht nur heller, sie drehen zur Partnerfarbe
     (Rot → Pink, Blau → Periwinkel, Gelb → Pfirsich/Rosa). Ohne Hand-Werte wird der Partner geschätzt. */
  function lerpHue(a, b, t) { let d = ((b - a + 540) % 360) - 180; return (a + d * t + 360) % 360; }
  function autoHand(seed) {
    const warm = seed.h < 120 || seed.h > 330;
    const p = clamp({ l: 0.8, c: Math.max(0.09, seed.c * 0.75), h: (seed.h + (warm ? -28 : 16) + 360) % 360 });
    return { partner: [hex(p)], third: hex(clamp({ l: 0.74, c: Math.max(0.1, seed.c * 0.85), h: (seed.h + (warm ? -40 : 24) + 360) % 360 })) };
  }
  /* Hand-Text-Ton: gilt, solange er 4.5 gegen die Gründe und gegen die graue Knopf-Fläche (Fill 12 % auf Weiss) hält;
     sonst im selben Ton und Chroma minimal dunkler (Omni #9a6200 auf dem grauen Knopf: 4.3 → nachgedunkelt) */
  const FILL_ON_SURFACE = '#efeff0';
  function handTextOn(hx, grounds) {
    const g = [...grounds, FILL_ON_SURFACE], o = parse(hx);
    return minContrast(hx.toLowerCase(), g) >= 4.5 ? { ...o, hex: hx.toLowerCase() } : darkenTo(o, 4.5, g);
  }
  function scale(seedIn, grounds, hand) {
    const seed = clamp(parse(seedIn));
    const steps = [];
    const cont = hand && hand.container ? parse(hand.container) : null;
    const partner = parse(((hand && hand.partner) || autoHand(seed).partner)[0]);
    for (let i = 0; i < 8; i++) {
      if (cont && i === 2) { steps.push(cont); continue; }
      /* Stufen 1–3 im Ton der Fläche, 4–8 wandern zum Partner (Ton und Chroma), Helligkeit bleibt Ziel */
      const t = i < 3 ? 0 : (i - 2) / 6;
      const h0 = cont ? cont.h : seed.h;
      steps.push(clamp({ l: LIGHT_L[i], c: Math.max(seed.c * LIGHT_C[i], t * partner.c), h: lerpHue(h0, partner.h, t * 0.6) }));
    }
    steps.push(seed);
    const hd = darkHue(seed.h);
    const s10 = clamp({ l: Math.max(0.16, seed.l - 0.05), c: seed.c, h: (seed.h + hd) / 2 });
    steps.push(s10);
    let s11 = darkenTo({ l: Math.min(0.56, s10.l - 0.03), c: Math.min(seed.c, 0.17), h: hd }, TARGET.text, grounds);
    /* Hand-Text-Ton gilt, solange er WCAG AA (4.5) gegen die Gründe hält */
    if (hand && hand.text) s11 = handTextOn(hand.text, grounds);
    steps.push(clamp(s11));
    steps.push(clamp({ l: Math.max(0.1, Math.min(0.3, s11.l - 0.12)), c: seed.c * 0.55, h: hd }));
    return steps.map((o) => ({ ...o, hex: o.hex || hex(o) }));
  }

  /* ---------- Rollen ---------- */
  function roles(seedIn, ground, handIn) {
    const grounds = [ground.surface, ground.page];
    const seed = clamp(parse(seedIn));
    const hand = handIn || null;
    const s = scale(seed, grounds, hand);
    s[8] = { ...s[8], hex: s[8].hex.toLowerCase() };
    const white = '#ffffff';
    let solid = s[8], on = white;
    const cw = contrast(white, solid.hex);
    if (hand && hand.on && contrast(hand.on, solid.hex) >= TARGET.onAccent) on = hand.on;
    else if (cw < TARGET.onAccent) {
      if (cw < 3 && contrast(s[11].hex, solid.hex) >= TARGET.onAccent) on = s[11].hex;
      else solid = darkenTo(seed, TARGET.onAccent, [white]);
    }
    const hoverL = on === white ? solid.l - 0.04 : solid.l - 0.03;
    let hover = { ...solid, l: hoverL, hex: hex({ ...solid, l: hoverL }) };
    if (contrast(on, hover.hex) < TARGET.onAccent) hover = solid;
    const handText = hand && hand.text ? handTextOn(hand.text, grounds) : null;
    const text = handText || (minContrast(s[8].hex, grounds) >= TARGET.text ? s[8] : s[10]);
    const indicator = minContrast(s[8].hex, grounds) >= TARGET.graphic ? s[8] : darkenTo(seed, TARGET.graphic, grounds);
    const nearNegative = deltaE(seed, NEGATIVE) < 0.08 || (seed.h >= 15 && seed.h <= 40 && seed.c > 0.1);
    /* Farbstufen (--cs-v-accent): getönte Flächen accent-3/accent-2 mit Text ≥4.5, kräftiges Label accent-12,
       Fokusring accent-9 nur bei ≥3:1 gegen die Gründe */
    /* Getönte Flächen in fester Chroma (nicht Prozent-Mischung), damit jede App auf den ersten Blick ihre Farbe zeigt:
       wash = Vorschlags-Zeile (ausgewogen), page = Seiten-, Kopf- und Tab-Grund (kräftig, Karten bleiben weiss),
       card = Kennzahl-Karte (kräftig). Helligkeit folgt dem Seitengrund des Themes. */
    const pageL = Math.min(parse(ground.page).l, 0.962);
    /* Getönte Flächen mit Hue-Shift: Ton der Hand-Fläche, Seite leicht zum Partner gedreht (nicht kreidig) */
    const pHand = hand || autoHand(seed);
    const pH = parse(pHand.partner[pHand.partner.length - 1]).h;
    const h0 = hand && hand.container ? parse(hand.container).h : seed.h;
    const tone = (l, c, t = 0) => { const o = clamp({ l, c, h: lerpHue(h0, pH, t) }); return { ...o, hex: hex(o) }; };
    /* EI 7: Seitengrund in „kräftig“ im Ton der Fläche (ohne Drehung zum Partner) und etwas sättiger, damit Paper (rot)
       und Omni (gelb) sich unterscheiden (ΔE ≥ 3, Ton ≥ 45°) */
    const wash = tone(0.962, 0.032), page = tone(pageL, 0.046, 0), card = tone(pageL - 0.05, 0.066, 0.1);
    const tintGrounds = [s[2].hex, s[1].hex, wash.hex, page.hex, card.hex, ...grounds];
    const tint = darkenTo({ l: s[10].l, c: s[10].c, h: s[10].h }, TARGET.dataText, tintGrounds);
    /* Neutraler Zweittext und Icons auf den getönten Gründen: Text ≥4.5, Grafik ≥3 */
    const n2 = parse(ground.text2 || '#5b616b'), n3 = parse(ground.text3 || '#868c96');
    const tGrounds = [page.hex, card.hex, wash.hex, s[2].hex];
    const muted = minContrast(hex(n2), tGrounds) >= TARGET.dataText ? { ...n2, hex: hex(n2) } : darkenTo(n2, TARGET.dataText, tGrounds);
    const pos0 = parse(POSITIVE);
    const positive = minContrast(POSITIVE, tGrounds) >= TARGET.dataText ? POSITIVE : darkenTo(pos0, TARGET.dataText, tGrounds).hex;
    const subtle = minContrast(hex(n3), tGrounds) >= TARGET.graphic ? { ...n3, hex: hex(n3) } : darkenTo(n3, TARGET.graphic, tGrounds);
    const strong = minContrast(s[11].hex, [s[2].hex, page.hex, ...grounds]) >= TARGET.text ? s[11] : darkenTo(s[11], TARGET.text, [s[2].hex, page.hex, ...grounds]);
    const focusAccent = minContrast(s[8].hex, [page.hex, ...grounds]) >= TARGET.graphic ? s[8].hex : null;
    /* Links und Chevrons in kräftig auf getöntem Grund: Akzenttext, sonst tint */
    const linkTint = minContrast(text.hex, [page.hex, ...grounds]) >= TARGET.dataText ? text.hex : tint.hex;
    /* Liegt der Akzent nah am Negativ-Rot, wird das Negativ-Rot der App kühler und dunkler (Abstand ΔE ≥ 0.09 zum Akzenttext) */
    let negative = NEGATIVE;
    if (nearNegative) {
      const n0 = parse(NEGATIVE);
      search: for (let dh = 0; dh <= 40; dh += 2) for (let l = n0.l; l >= 0.4; l -= 0.01) {
        const o = clamp({ l, c: n0.c, h: (n0.h - dh + 360) % 360 }), hx = hex(o);
        if (minContrast(hx, [page.hex, card.hex, ...grounds]) >= TARGET.dataText && deltaE(hx, text.hex) >= 0.091 && deltaE(hx, tint.hex) >= 0.091) { negative = hx; break search; }
      }
    }
    const partners = pHand.partner.map((x) => x.toLowerCase());
    const energy = { core: solid.hex, p1: partners[0], p2: (pHand.branch || partners[partners.length - 1]).toLowerCase(), end: partners[partners.length - 1], third: (pHand.third || partners[0]).toLowerCase(), list: partners };
    return {
      seed, steps: s, energy,
      bgAccent: solid.hex, bgAccentHover: hover.hex, textOnAccent: on,
      textAccent: text.hex, indicator: indicator.hex, border: indicator.hex,
      soft: s[2].hex, focusRing: text.hex, nearNegative,
      tintText: tint.hex, strongText: strong.hex, focusAccent, negative,
      washBg: wash.hex, pageBg: page.hex, cardBg: card.hex, mutedTint: muted.hex, subtleTint: subtle.hex, linkTint, positiveTint: positive,
      checks: {
        text: minContrast(text.hex, grounds), onAccent: contrast(on, solid.hex),
        indicator: minContrast(indicator.hex, grounds), focus: minContrast(text.hex, grounds),
        tint: minContrast(tint.hex, tintGrounds), strong: minContrast(strong.hex, [s[2].hex, page.hex, ...grounds]),
        mutedTint: minContrast(muted.hex, tGrounds), subtleTint: minContrast(subtle.hex, tGrounds), linkTint: minContrast(linkTint, [page.hex, ...grounds]), positiveTint: minContrast(positive, tGrounds),
        pageTint: deltaE(page.hex, ground.page), cardTint: deltaE(card.hex, ground.surface),
        focusAccent: focusAccent ? minContrast(focusAccent, grounds) : null, negative: minContrast(negative, grounds),
        negativeGap: deltaE(negative, text.hex),
      },
    };
  }

  /* ---------- Datenfarben ----------
     Orange dunkler, Ocker gedämpft: grösster Mindestabstand unter Deutan/Protan/Tritan-Simulation
     (tests/color-fuzz.js). Kategorien tragen immer zusätzlich Label, Wert oder Icon. */
  const DATA = [
    { id: 1, name: 'Blau', o: { l: 0.6, c: 0.17, h: 255 } },
    { id: 2, name: 'Grün', o: { l: 0.6, c: 0.15, h: 150 } },
    { id: 3, name: 'Orange', o: { l: 0.6, c: 0.17, h: 48 } },
    { id: 4, name: 'Rosé', o: { l: 0.6, c: 0.19, h: 5 } },
    { id: 5, name: 'Violett', o: { l: 0.58, c: 0.17, h: 295 } },
    { id: 6, name: 'Petrol', o: { l: 0.62, c: 0.11, h: 200 } },
    { id: 7, name: 'Ocker', o: { l: 0.62, c: 0.1, h: 85 } },
    { id: 8, name: 'Schiefer', o: { l: 0.55, c: 0.03, h: 255 } },
  ];
  const SPARE = [
    { name: 'Pflaume', o: { l: 0.48, c: 0.12, h: 340 } },
    { name: 'Moos', o: { l: 0.52, c: 0.09, h: 135 } },
    { name: 'Himmel', o: { l: 0.7, c: 0.1, h: 235 } },
    { name: 'Senf', o: { l: 0.72, c: 0.13, h: 100 } },
    { name: 'Lila', o: { l: 0.62, c: 0.15, h: 330 } },
  ];
  function dataEntry(o, grounds) {
    const g = minContrast(hex(o), grounds) >= TARGET.graphic ? { ...clamp(o), hex: hex(o) } : darkenTo(o, TARGET.graphic, grounds);
    const t = darkenTo(o, TARGET.dataText, grounds, g.l);
    const onW = contrast('#ffffff', g.hex);
    const on = onW >= TARGET.graphic ? '#ffffff' : '#16181d';
    return { graphic: g.hex, text: t.hex, on, onContrast: contrast(on, g.hex), o: clamp(o) };
  }
  /* Datenfarbe, die dem App-Akzent zu nahe kommt (ΔE OK < 0.1), durch eine freie Ersatzfarbe ersetzen */
  function dataPalette(seedIn, ground) {
    const grounds = [ground.surface, ground.page];
    const seed = seedIn ? clamp(parse(seedIn)) : null;
    const used = [];
    return DATA.map((d) => {
      let o = d.o, swapped = null;
      if (seed && deltaE(seed, o) < 0.1) {
        const sp = SPARE.find((x) => !used.includes(x.name) && deltaE(seed, x.o) >= 0.1 && DATA.every((y) => y.id === d.id || deltaE(y.o, x.o) >= 0.08));
        if (sp) { used.push(sp.name); o = sp.o; swapped = sp.name; }
      }
      return { id: d.id, name: swapped || d.name, swapped, ...dataEntry(o, grounds) };
    });
  }

  /* ---------- CSS ---------- */
  function accentCss(app, themeId, ground) {
    const r = roles(app.seed, ground, app.hand);
    const e = r.energy;
    /* Verlauf „Kernfarbe mit leuchtendem Ende“: Kern bis 55 %, dann in oklch zum Partner (keine graue Mitte) */
    const stops = e.list.length > 1 ? `${e.core} 55%, ${e.list[0]} 80%, ${e.list[1]}` : `${e.core} 55%, ${e.list[0]}`;
    const lines = [
      `--cs-color-energy-core: ${e.core};`,
      `--cs-color-energy-1: ${e.p1};`,
      `--cs-color-energy-2: ${e.p2};`,
      `--cs-color-energy-end: ${e.end};`,
      `--cs-color-energy-third: ${e.third};`,
      `--cs-energy-stops: ${stops};`,
      `--cs-color-bg-accent: ${r.bgAccent};`,
      `--cs-color-bg-accent-hover: ${r.bgAccentHover};`,
      `--cs-color-bg-accent-soft: ${r.soft};`,
      `--cs-color-text-accent: ${r.textAccent};`,
      `--cs-color-text-on-accent: ${r.textOnAccent};`,
      `--cs-color-indicator-accent: ${r.indicator};`,
      `--cs-color-border-accent: ${r.border};`,
      /* Links: Akzenttext; liegt der Akzent nah am Negativ-Rot, Text neutral und nur das Icon im Akzent */
      `--cs-color-text-link: ${r.nearNegative ? 'var(--cs-color-text-default)' : r.textAccent};`,
      `--cs-accent-near-negative: ${r.nearNegative ? 1 : 0};`,
      ...r.steps.map((s, i) => `--cs-accent-${i + 1}: ${s.hex};`),
      /* Farbstufen ausgewogen und kräftig (components.css, Block „Farbstufen“) */
      `--cs-color-link-accent: ${r.textAccent};`,
      `--cs-color-bg-accent-wash: ${r.washBg};`,
      `--cs-color-bg-accent-page: ${r.pageBg};`,
      `--cs-color-bg-accent-card: ${r.cardBg};`,
      `--cs-color-text-muted-tint: ${r.mutedTint};`,
      `--cs-color-text-subtle-tint: ${r.subtleTint};`,
      `--cs-color-link-tint: ${r.linkTint};`,
      `--cs-color-positive-tint: ${r.positiveTint};`,
      `--cs-color-text-accent-tint: ${r.tintText};`,
      `--cs-color-text-accent-strong: ${r.strongText};`,
      `--cs-color-focus-accent: ${r.focusAccent || 'var(--cs-neutral-text-1)'};`,
      `--cs-color-negative-app: ${r.negative};`,
    ];
    dataPalette(app.seed, ground).forEach((d) => {
      if (d.swapped) lines.push(`--cs-color-data-${d.id}: ${d.graphic};`, `--cs-color-data-${d.id}-text: ${d.text};`, `--cs-color-data-${d.id}-on: ${d.on};`);
    });
    return `[data-cs-theme="${themeId}"][data-cs-app="${app.id}"] {\n  ${lines.join('\n  ')}\n}`;
  }
  function dataCss(themeId, ground) {
    const lines = dataPalette(null, ground).flatMap((d) => [`--cs-color-data-${d.id}: ${d.graphic};`, `--cs-color-data-${d.id}-text: ${d.text};`, `--cs-color-data-${d.id}-on: ${d.on};`]);
    return `[data-cs-theme="${themeId}"] {\n  ${lines.join('\n  ')}\n}`;
  }

  /* ---------- CLI ---------- */
  function readThemes(dir) {
    const fs = require('fs'), path = require('path');
    const { THEMES } = require(path.join(dir, 'brand.js'));
    return THEMES.map((t) => {
      const css = fs.readFileSync(path.join(dir, 'themes', t.id + '.css'), 'utf8');
      const get = (name) => { const m = css.match(new RegExp(`--cs-neutral-${name}:\\s*(#[0-9a-fA-F]{6})`)); if (!m) throw new Error(`${t.id}: --cs-neutral-${name} fehlt`); return m[1].toLowerCase(); };
      const txt = (n) => { const m = css.match(new RegExp(`--cs-neutral-text-${n}:\\s*(#[0-9a-fA-F]{6})`)); return m ? m[1].toLowerCase() : undefined; };
      return { id: t.id, ground: { page: get('page'), surface: get('surface'), text2: txt(2), text3: txt(3) } };
    });
  }
  function cli(args) {
    const fs = require('fs'), path = require('path');
    const dir = __dirname;
    const { APPS } = require(path.join(dir, 'brand.js'));
    const themes = readThemes(dir);
    const head = '/* Erzeugt von color.js (node color.js build). Nicht von Hand ändern. */\n@layer cs.accent {\n';
    if (args[0] === 'build') {
      fs.mkdirSync(path.join(dir, 'accents'), { recursive: true });
      APPS.forEach((app) => {
        const css = head + themes.map((t) => accentCss(app, t.id, t.ground)).join('\n') + '\n}\n';
        fs.writeFileSync(path.join(dir, 'accents', `accent-${app.id}.css`), css);
      });
      fs.writeFileSync(path.join(dir, 'tokens', 'data.css'), head.replace('cs.accent', 'cs.tokens') + themes.map((t) => dataCss(t.id, t.ground)).join('\n') + '\n}\n');
      console.log(`geschrieben: accents/accent-{${APPS.map((a) => a.id).join(',')}}.css, tokens/data.css`);
    } else if (args[0] === 'accent') {
      const app = APPS.find((a) => a.id === args[1]);
      if (!app) throw new Error('App unbekannt: ' + args[1]);
      console.log(head + themes.map((t) => accentCss(app, t.id, t.ground)).join('\n') + '\n}');
    } else if (args[0] === 'roles') {
      const t = themes[0];
      const app = APPS.find((a) => a.id === args[1]);
      const r = roles(app ? app.seed : args[1], t.ground, app && app.hand);
      console.log(JSON.stringify({ seed: oklchString(r.seed), steps: r.steps.map((x) => x.hex), bgAccent: r.bgAccent, textOnAccent: r.textOnAccent, textAccent: r.textAccent, indicator: r.indicator, nearNegative: r.nearNegative, tintText: r.tintText, strongText: r.strongText, focusAccent: r.focusAccent, negative: r.negative, washBg: r.washBg, pageBg: r.pageBg, cardBg: r.cardBg, mutedTint: r.mutedTint, subtleTint: r.subtleTint, linkTint: r.linkTint, checks: r.checks }, null, 2));
    } else {
      console.log('node color.js build | accent <app> | roles "<seed>"');
    }
  }

  return { parse, hex, clamp, contrast, deltaE, scale, roles, dataPalette, accentCss, dataCss, oklchString, TARGET, DATA, cli };
});
