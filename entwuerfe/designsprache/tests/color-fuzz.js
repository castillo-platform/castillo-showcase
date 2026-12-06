#!/usr/bin/env node
/* Fuzz-Test für color.js: Seed-Raster × alle Theme-Gründe.
   Prüft Kontrast-Rollen (auch Farbstufen: getönte Flächen, accent-12, Fokus accent-9, Negativ-Rot der App), Monotonie der Stufen 10–12, Parser (hex/rgb/oklch gleichwertig, Unsinn wirft),
   Datenfarben (Grafik ≥3:1, Text ≥4.5:1, Ersatz bei Akzent-Nähe) und Farbfehlsichtigkeit (CVD).
   Aufruf: node tests/color-fuzz.js   (Exit 1 bei einem Fund) */
'use strict';
const path = require('path');
const C = require(path.join(__dirname, '..', 'color.js'));
const { APPS } = require(path.join(__dirname, '..', 'brand.js'));
const fs = require('fs');

const fails = [];
const fail = (m) => { if (fails.length < 40) fails.push(m); else if (fails.length === 40) fails.push('…'); };
const grounds = ['ruhig', 'warm', 'praezise'].map((id) => {
  const css = fs.readFileSync(path.join(__dirname, '..', 'themes', id + '.css'), 'utf8');
  const g = (n) => css.match(new RegExp(`--cs-neutral-${n}:\\s*(#[0-9a-fA-F]{6})`))[1];
  return { id, surface: g('surface'), page: g('page') };
});

/* ---------- 1. Rollen über ein Seed-Raster ---------- */
let seeds = 0;
for (let l = 0.3; l <= 0.9001; l += 0.05)
  for (let c = 0.02; c <= 0.26; c += 0.03)
    for (let h = 0; h < 360; h += 12) {
      const seed = `oklch(${l.toFixed(2)} ${c.toFixed(2)} ${h})`;
      for (const g of grounds) {
        seeds++;
        let r;
        try { r = C.roles(seed, g); } catch (e) { fail(`${seed} ${g.id}: wirft ${e.message}`); continue; }
        const tag = `${seed} @${g.id}`;
        if (r.checks.text < C.TARGET.text - 1e-6) fail(`${tag}: Akzenttext ${r.checks.text.toFixed(2)} < 5.0`);
        if (r.checks.onAccent < C.TARGET.onAccent - 1e-6) fail(`${tag}: Schrift auf Akzent ${r.checks.onAccent.toFixed(2)} < 4.5`);
        if (r.checks.indicator < C.TARGET.graphic - 1e-6) fail(`${tag}: Indikator ${r.checks.indicator.toFixed(2)} < 3.0`);
        if (r.checks.focus < 3 - 1e-6) fail(`${tag}: Fokusring ${r.checks.focus.toFixed(2)} < 3.0`);
        const L = r.steps.map((s) => s.l);
        if (!(L[9] > L[10] && L[10] > L[11])) fail(`${tag}: Stufen 10–12 nicht streng monoton (${L.slice(9).map((x) => x.toFixed(3)).join(' > ')})`);
        for (let i = 1; i < 8; i++) if (!(L[i - 1] > L[i])) fail(`${tag}: Stufen 1–8 nicht monoton bei ${i + 1}`);
        if (r.steps.some((s) => !/^#[0-9a-f]{6}$/.test(s.hex))) fail(`${tag}: ungültiges Hex`);
        /* Farbstufen ausgewogen/kräftig: Text auf accent-3/accent-2 ≥4.5, Label accent-12 ≥5, Fokus accent-9 nur bei ≥3,
           Negativ-Rot der App ≥4.5 und mit Abstand zum Akzenttext, wenn der Akzent nah am Rot liegt */
        if (r.checks.tint < C.TARGET.dataText - 1e-6) fail(`${tag}: Text auf getönter Fläche ${r.checks.tint.toFixed(2)} < 4.5`);
        if (r.checks.strong < C.TARGET.text - 1e-6) fail(`${tag}: kräftiges Label ${r.checks.strong.toFixed(2)} < 5.0`);
        if (r.focusAccent && r.checks.focusAccent < 3 - 1e-6) fail(`${tag}: Fokus accent-9 ${r.checks.focusAccent.toFixed(2)} < 3.0`);
        if (r.checks.negative < C.TARGET.dataText - 1e-6) fail(`${tag}: Negativ-Rot ${r.checks.negative.toFixed(2)} < 4.5`);
        if (r.nearNegative && r.checks.negativeGap < 0.09 - 1e-6) fail(`${tag}: Negativ-Rot zu nah am Akzenttext (ΔE ${r.checks.negativeGap.toFixed(3)})`);
        const hoverOk = C.contrast(r.textOnAccent, r.bgAccentHover) >= C.TARGET.onAccent - 1e-6;
        if (!hoverOk) fail(`${tag}: Hover-Fläche unter 4.5`);
      }
    }

/* ---------- 2. Parser ---------- */
const same = [
  ['#1f53b8', 'rgb(31, 83, 184)', 'rgb(31 83 184)'],
  ['#ffffff', '#fff', 'rgb(255,255,255)'],
  ['#c8102e', 'rgb(200 16 46 / 1)', 'RGB(200,16,46)'],
];
for (const set of same) {
  const hs = set.map((x) => C.hex(C.parse(x)));
  if (new Set(hs).size !== 1) fail(`Parser uneinig: ${set.join(' | ')} → ${hs.join(' ')}`);
}
const ok = C.parse('oklch(0.47 0.17 262)'); const okp = C.parse('oklch(47% 0.17 262deg)');
if (Math.abs(ok.l - okp.l) > 1e-9 || ok.h !== okp.h) fail('oklch mit % und deg nicht gleichwertig');
for (const bad of ['', 'foo', '#12', '#12345', '#ggg', 'rgb(1,2)', 'rgb(300,0,0)', 'oklch(a b c)', 'oklch(0.5 0.1)', 'hsl(10 50% 50%)', null, undefined, NaN, { l: NaN, c: 0, h: 0 }, { l: 2, c: 0, h: 0 }]) {
  let threw = false;
  try { C.parse(bad); } catch { threw = true; }
  if (!threw) fail(`Parser nimmt Unsinn an: ${JSON.stringify(bad)}`);
}

/* ---------- 3. Datenfarben je App und Grund ---------- */
const cvd = {
  /* Machado et al. 2009, Schweregrad 1.0, in linearem sRGB */
  protan: [[0.152286, 1.052583, -0.204868], [0.114503, 0.786281, 0.099216], [-0.003882, -0.048116, 1.051998]],
  deutan: [[0.367322, 0.860646, -0.227968], [0.280085, 0.672501, 0.047413], [-0.01182, 0.04294, 0.968881]],
  tritan: [[1.255528, -0.076749, -0.178779], [-0.078411, 0.930809, 0.147602], [0.004733, 0.691367, 0.3039]],
};
const dec = (v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
const enc = (v) => { v = Math.min(1, Math.max(0, v)); return v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055; };
function simulate(hx, m) {
  const rgb = [0, 2, 4].map((i) => dec(parseInt(hx.slice(1 + i, 3 + i), 16) / 255));
  const out = m.map((row) => row[0] * rgb[0] + row[1] * rgb[1] + row[2] * rgb[2]);
  return '#' + out.map((v) => Math.round(enc(v) * 255).toString(16).padStart(2, '0')).join('');
}
const cvdReport = {};
for (const g of grounds) {
  for (const app of [null, ...APPS]) {
    const pal = C.dataPalette(app && app.seed, g);
    const tag = `${app ? app.id : 'basis'} @${g.id}`;
    pal.forEach((d) => {
      if (Math.min(C.contrast(d.graphic, g.surface), C.contrast(d.graphic, g.page)) < 3 - 1e-6) fail(`${tag}: Datenfarbe ${d.id} Grafik < 3:1`);
      if (Math.min(C.contrast(d.text, g.surface), C.contrast(d.text, g.page)) < 4.5 - 1e-6) fail(`${tag}: Datenfarbe ${d.id} Text < 4.5:1`);
      if (d.onContrast < 3 - 1e-6) fail(`${tag}: Glyphe auf Datenfarbe ${d.id} < 3:1`);
      if (app && C.deltaE(C.parse(app.seed), C.parse(d.graphic)) < 0.08 && !d.swapped) fail(`${tag}: Datenfarbe ${d.id} zu nah am Akzent und nicht ersetzt`);
    });
    if (!app) {
      for (const [k, m] of Object.entries(cvd)) {
        let min = Infinity, pair = '';
        for (let i = 0; i < pal.length; i++) for (let j = i + 1; j < pal.length; j++) {
          const d = C.deltaE(simulate(pal[i].graphic, m), simulate(pal[j].graphic, m));
          if (d < min) { min = d; pair = `${pal[i].name}/${pal[j].name}`; }
        }
        cvdReport[`${g.id} ${k}`] = `${min.toFixed(3)} (${pair})`;
        if (min < 0.025) fail(`${g.id} ${k}: Datenfarben ${pair} unter Simulation ΔE ${min.toFixed(3)} < 0.025`);
      }
    }
  }
}
/* Normalsicht: alle Paare deutlich verschieden */
for (const g of grounds) {
  const pal = C.dataPalette(null, g);
  for (let i = 0; i < pal.length; i++) for (let j = i + 1; j < pal.length; j++) {
    const d = C.deltaE(pal[i].graphic, pal[j].graphic);
    if (d < 0.08) fail(`${g.id}: Datenfarben ${pal[i].name}/${pal[j].name} ΔE ${d.toFixed(3)} < 0.08`);
  }
}

/* ---------- 4. Erzeugte CSS stimmt mit der Engine überein ---------- */
for (const app of APPS) {
  const css = fs.readFileSync(path.join(__dirname, '..', 'accents', `accent-${app.id}.css`), 'utf8');
  for (const g of grounds) {
    const r = C.roles(app.seed, g, app.hand);
    const block = css.split(`[data-cs-theme="${g.id}"][data-cs-app="${app.id}"]`)[1] || '';
    if (!block.includes(`--cs-color-text-accent: ${r.textAccent};`)) fail(`accent-${app.id}.css veraltet für ${g.id} (node color.js build)`);
  }
}

console.log(`color-fuzz: ${seeds} Seed×Grund-Kombinationen, Parser, Datenfarben, CVD`);
console.log('CVD kleinster ΔE (OK) unter Simulation, Grafik-Stufe:');
for (const [k, v] of Object.entries(cvdReport)) console.log(`  ${k.padEnd(16)} ${v}`);
if (fails.length) { console.log(`\n${fails.length} Fund(e):\n- ` + fails.join('\n- ')); process.exit(1); }
console.log('grün');
