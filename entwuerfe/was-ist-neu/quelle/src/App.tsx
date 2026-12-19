// Draft "Was ist neu": three directions for an in-app note after an update, built from the real
// design module (Sheet, Group, Row, IconChip, TabBar, Sidebar …). Invented apps and data only.
import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { AppShell } from './foundation/AppShell.js';
import { toast } from './foundation/toast.js';
import { TopBar, LargeTitle, Logo, HeadButton, TabBar, MoreSheet, Sidebar, SidebarProfile, useLargeTitle, type TabItem, type MoreTile } from './foundation/DesignShell.js';
import {
  Group, Row, SectionHead, Button, Icon, IconChip, Segment, Avatar, Toasts, useBreakpoint, Sheet, Disclosure, TextAction, CloseButton,
  StatBand, Status, Tabs, EmptyState, MediaTile, TileGrid, ButtonRow, registerIcons, type ChipColor,
} from './foundation/Design.js';
import { APPS, TEXT_CASES, TOUREN_214_EN, MODEL_RULES, type AppId, type Release, type Feature, type Commit } from './data.js';
import { FeatureVisual, BeforeAfter, Scene } from './visuals.js';

// Lucide glyphs the set does not have (ISC licence, lucide.dev)
registerIcons({
  mountain: '<path d="m8 3 4 8 5-5 5 15H2L8 3z"/>',
  download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" x2="12" y1="15" y2="3"/>',
  cloudLightning: '<path d="M6 16.326A7 7 0 1 1 15.71 8h1.79a4.5 4.5 0 0 1 .5 8.973"/><path d="m13 12-3 5h4l-3 5"/>',
  image: '<rect width="18" height="18" x="3" y="3" rx="2" ry="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21"/>',
  route: '<circle cx="6" cy="19" r="3"/><path d="M9 19h8.5a3.5 3.5 0 0 0 0-7h-11a3.5 3.5 0 0 1 0-7H15"/><circle cx="18" cy="5" r="3"/>',
  layers: '<path d="m12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83Z"/><path d="m22 17.65-9.17 4.16a2 2 0 0 1-1.66 0L2 17.65"/><path d="m22 12.65-9.17 4.16a2 2 0 0 1-1.66 0L2 12.65"/>',
  gitCommit: '<circle cx="12" cy="12" r="3"/><line x1="3" x2="9" y1="12" y2="12"/><line x1="15" x2="21" y1="12" y2="12"/>',
  filter: '<polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3"/>',
  package: '<path d="m7.5 4.27 9 5.15"/><path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z"/><path d="m3.3 7 8.7 5 8.7-5"/><path d="M12 22V12"/>',
  sparkle: '<path d="M9.94 14.06 4 20"/><path d="m14 4-1.5 4.5L8 10l4.5 1.5L14 16l1.5-4.5L20 10l-4.5-1.5Z"/>',
});

type Dir = 'A' | 'B' | 'C';
type Route = 'home' | 'list' | 'news' | 'text';
const DIRS: { id: Dir; short: string; name: string; line: string }[] = [
  { id: 'A', short: 'Sheet', name: 'Sheet nach dem Update', line: 'Beim ersten Öffnen nach einem Update kommt ein Sheet mit bis zu vier Neuerungen.' },
  { id: 'B', short: 'Punkt und Verlauf', name: 'Punkt und Verlauf', line: 'Nichts springt auf. Ein Punkt am Profil führt zur Seite Neuigkeiten.' },
  { id: 'C', short: 'Karte', name: 'Karte auf der Startseite', line: 'Oben auf der Startseite steht eine Karte, bis du sie ausblendest.' },
];
const ROUTES: Route[] = ['home', 'list', 'news', 'text'];

// ------------------------------------------------------------------ state (URL hash + localStorage)
// Seen state per app: the id of the newest release the person has seen (what the real module
// would keep in localStorage). Missing = fresh install: nothing is shown, the newest counts as seen.
const SEEN_KEY = 'wn.seen.';
function readSeen(app: AppId): string {
  return localStorage.getItem(SEEN_KEY + app) ?? APPS[app].releases[1]!.id; // the draft starts one update behind
}
function useHashRoute(): [Route, (r: Route) => void] {
  const read = () => { const h = location.hash.slice(1) as Route; return ROUTES.includes(h) ? h : 'home'; };
  const [route, setRoute] = useState<Route>(read);
  useEffect(() => { const on = () => setRoute(read()); addEventListener('hashchange', on); return () => removeEventListener('hashchange', on); }, []);
  const go = useCallback((r: Route) => { if (r !== read()) location.hash = r; document.querySelector('.app-shell-main')?.scrollTo({ top: 0 }); }, []);
  return [route, go];
}
function useStored<T extends string>(key: string, initial: T, valid: readonly T[]): [T, (v: T) => void] {
  const [v, setV] = useState<T>(() => { const s = localStorage.getItem(key) as T | null; return s && valid.includes(s) ? s : initial; });
  return [v, (n: T) => { localStorage.setItem(key, n); setV(n); }];
}

/** The releases newer than the seen one, newest first. */
function unseenOf(app: AppId, seen: string): Release[] {
  const all = APPS[app].releases;
  const i = all.findIndex((r) => r.id === seen);
  return i < 0 ? all : all.slice(0, i);
}

function AppMark({ app, size = 'md' }: { app: AppId; size?: 'sm' | 'md' | 'lg' }) {
  return <IconChip icon={APPS[app].icon} color="accent" size={size} className="wn-appmark" />;
}

// ------------------------------------------------------------------ the note itself (sheet body, card details, preview)
function FeatureRows({ features, label = 'Neuerungen' }: { features: Feature[]; label?: string }) {
  return (
    <Group label={label} className="wn-features">
      {features.map((f, i) => (
        <Row key={f.title} title={f.title} subtitle={f.text} subtitleWrap wrap lead={<IconChip icon={f.icon} color={((i % 4) + 1) as ChipColor} size="md" />} leadAlign="start" />
      ))}
    </Group>
  );
}

function Fixes({ fixes, title = 'Kleinere Verbesserungen' }: { fixes: string[]; title?: string }) {
  if (!fixes.length) return null;
  return (
    <Disclosure title={title} summary={`${fixes.length} ${fixes.length === 1 ? 'Korrektur' : 'Korrekturen'}`} icon="check">
      <ul className="wn-fixes">{fixes.map((f) => <li key={f}><Icon name="check" />{f}</li>)}</ul>
    </Disclosure>
  );
}

/** One or more unseen releases merged into one note: newest features first, at most four. */
function NoteBody({ app, releases, onHistory, en }: { app: AppId; releases: Release[]; onHistory?: () => void; en?: boolean }) {
  const newest = releases[0]!;
  const src = en && newest.id === 't214' ? { ...newest, ...TOUREN_214_EN } : newest;
  const all = en && newest.id === 't214' ? src.features : releases.flatMap((r) => r.features);
  const shown = all.slice(0, 4);
  const rest = all.length - shown.length;
  const fixes = en && newest.id === 't214' ? src.fixes : releases.flatMap((r) => r.fixes);
  const lead = shown.find((f) => f.visual);
  const meta = releases.length > 1
    ? `${releases.length} Updates seit deinem letzten Besuch · bis ${newest.date}`
    : en ? `${newest.label} · 18 December` : `${newest.label} · ${newest.date}`;
  return (
    <div className="wn-note">
      <header className="wn-note__head">
        <AppMark app={app} size="lg" />
        <div>
          <p className="wn-note__over">{meta}</p>
          <h3 className="wn-note__title">{src.title}</h3>
        </div>
      </header>
      {lead?.visual && <FeatureVisual kind={lead.visual} />}
      <FeatureRows features={shown} label={en ? 'New features' : undefined} />
      {rest > 0 && <p className="wn-more">{en ? `${rest} more in the history` : `Dazu ${rest} weitere ${rest === 1 ? 'Neuerung' : 'Neuerungen'} im Verlauf`}</p>}
      <Fixes fixes={fixes} title={en ? 'Smaller improvements' : undefined} />
      {onHistory && <TextAction icon="clock" onClick={onHistory}>{en ? 'All updates' : 'Alle Neuigkeiten'}</TextAction>}
    </div>
  );
}

function NoteSheet({ open, app, releases, onClose, onHistory }: { open: boolean; app: AppId; releases: Release[]; onClose: () => void; onHistory: () => void }) {
  return (
    <Sheet open={open && releases.length > 0} onClose={onClose} title={`Neu in ${APPS[app].name}`} closeLabel="Schliessen" tall
      foot={<Button variant="primary" block onClick={onClose}>Weiter</Button>}>
      {releases.length > 0 && <NoteBody app={app} releases={releases} onHistory={onHistory} />}
    </Sheet>
  );
}

// ------------------------------------------------------------------ C: inline card on the start page
function InlineCard({ app, releases, onOpen, onDismiss }: { app: AppId; releases: Release[]; onOpen: () => void; onDismiss: () => void }) {
  const [closing, setClosing] = useState(false);
  const newest = releases[0];
  const features = releases.flatMap((r) => r.features);
  const lead = features[0];
  const dismiss = () => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) { onDismiss(); return; }
    setClosing(true);
    setTimeout(onDismiss, 260);
  };
  if (!newest || !lead) return null;
  return (
    <div className="wn-cardwrap" data-closing={closing ? '' : undefined}>
      <section className="wn-card" aria-label={`Neu in ${APPS[app].name}`}>
        <div className="wn-card__head">
          <AppMark app={app} size="sm" />
          <p className="wn-card__over">Neu in {newest.label}</p>
          <CloseButton label="Ausblenden" onClick={dismiss} />
        </div>
        <button type="button" className="wn-card__main" onClick={onOpen}>
          <span className="wn-card__title">{lead.title}</span>
          <span className="wn-card__text">{lead.text}</span>
        </button>
        {lead.visual && <FeatureVisual kind={lead.visual} compact />}
        <div className="wn-card__foot">
          <span className="wn-card__chips" aria-hidden="true">
            {features.slice(1, 4).map((f, i) => <IconChip key={f.title} icon={f.icon} color={((i + 1) % 4 + 1) as ChipColor} size="sm" />)}
          </span>
          <Button variant="secondary" size="small" onClick={onOpen}>{features.length > 1 ? `Alle ${features.length} ansehen` : 'Ansehen'}</Button>
        </div>
      </section>
    </div>
  );
}

// ------------------------------------------------------------------ app screens (invented content)
function Home({ app }: { app: AppId }) {
  if (app === 'touren') {
    return (
      <>
        <SectionHead title="Nächste Tour" />
        <Group>
          <Row title="Runde am Hirschsee" subtitle={['Samstag, 21. Dezember', 'Treffpunkt 8:30']} lead={<IconChip icon="mountain" color={1} size="md" />} value="14.2 km" meta="↑ 640 m" />
        </Group>
        <StatBand items={[{ label: 'Diesen Monat', value: '62.4 km' }, { label: 'Höhenmeter', value: '3’180 m' }, { label: 'Touren', value: '5' }, { label: 'Gehzeit', value: '21:40 h' }]} />
        <SectionHead title="Zuletzt gegangen" count={4} />
        <Group>
          <Row title="Gratweg am Rabenkopf" subtitle={['14. Dezember', '3 Personen']} lead={<IconChip icon="mountain" color={2} />} value="11.8 km" meta="↑ 910 m" />
          <Row title="Waldrunde Lindenhof" subtitle={['8. Dezember', 'allein']} lead={<IconChip icon="leaf" color={3} />} value="7.4 km" meta="↑ 210 m" />
          <Row title="Über die Drei Brunnen" subtitle={['1. Dezember', '4 Personen']} lead={<IconChip icon="mountain" color={4} />} value="16.0 km" meta="↑ 780 m" />
          <Row title="Abendrunde am Bach" subtitle={['29. November', '2 Personen']} lead={<IconChip icon="leaf" color={5} />} value="5.2 km" meta="↑ 90 m" />
        </Group>
      </>
    );
  }
  if (app === 'vorrat') {
    return (
      <>
        <SectionHead title="Geht bald aus" count={3} />
        <div className="wn-fillbox"><FeatureVisual kind="fill" /></div>
        <SectionHead title="Einkaufsliste" count={4} />
        <Group>
          <Row title="Reis, 2 kg" subtitle="automatisch, unter einem Viertel" lead={<IconChip icon="cart" color={1} />} />
          <Row title="Haferflocken" subtitle="von Mara" lead={<IconChip icon="wheat" color={3} />} />
          <Row title="Tomaten, gehackt" subtitle="3 Dosen" lead={<IconChip icon="basket" color={4} />} />
          <Row title="Backpapier" subtitle="von Jonas" lead={<IconChip icon="basket" color={7} />} />
        </Group>
      </>
    );
  }
  return (
    <>
      <SectionHead title="Zuletzt hinzugefügt" count={3} />
      <TileGrid label="Alben">
        <MediaTile art={<Scene variant={1} />} ratio={4 / 3} title="Sommer am See" subtitle="312 Fotos" />
        <MediaTile art={<Scene variant={2} />} ratio={4 / 3} title="Herbstferien" subtitle="148 Fotos" />
        <MediaTile art={<Scene variant={3} />} ratio={4 / 3} title="Schneetage" subtitle="57 Fotos" />
        <MediaTile art={<Scene variant={4} />} ratio={4 / 3} title="Geburtstag Ben" subtitle="86 Fotos" />
      </TileGrid>
      <SectionHead title="Diese Woche" />
      <Group>
        <Row title="27 neue Fotos" subtitle="von Elif und Jonas in Sommer am See" lead={<IconChip icon="image" color={1} />} meta="heute" />
        <Row title="Fotobuch Herbstferien" subtitle="PDF mit 36 Seiten, bereit zum Drucken" lead={<IconChip icon="book" color={2} />} meta="Mittwoch" />
      </Group>
    </>
  );
}

function List({ app }: { app: AppId }) {
  const rows: Record<AppId, [string, string, string][]> = {
    touren: [['Runde am Hirschsee', '14.2 km · ↑ 640 m', 'geplant'], ['Gratweg am Rabenkopf', '11.8 km · ↑ 910 m', '14.12.'], ['Waldrunde Lindenhof', '7.4 km · ↑ 210 m', '8.12.'], ['Über die Drei Brunnen', '16.0 km · ↑ 780 m', '1.12.'], ['Abendrunde am Bach', '5.2 km · ↑ 90 m', '29.11.'], ['Kammweg Hohe Platte', '19.6 km · ↑ 1’120 m', '16.11.']],
    vorrat: [['Mehl', 'Backen', '1.2 kg'], ['Reis', 'Grundvorrat', '0.4 kg'], ['Olivenöl', 'Öl & Essig', '0.6 l'], ['Haferflocken', 'Frühstück', '0.9 kg'], ['Linsen, rot', 'Grundvorrat', '1.5 kg'], ['Tomaten, gehackt', 'Dosen', '2 Dosen']],
    fotobuch: [['Sommer am See', '4 Personen', '312'], ['Herbstferien', '2 Personen', '148'], ['Schneetage', 'nur du', '57'], ['Geburtstag Ben', '3 Personen', '86'], ['Garten 2026', 'nur du', '203']],
  };
  return (
    <Group>
      {rows[app].map(([t, s, v], i) => <Row key={t} title={t} subtitle={s} value={v} lead={<IconChip icon={app === 'vorrat' ? 'basket' : APPS[app].icon} color={((i % 8) + 1) as ChipColor} />} />)}
    </Group>
  );
}

// ------------------------------------------------------------------ B: history page
function News({ app, fresh }: { app: AppId; fresh: Set<string> }) {
  const releases = APPS[app].releases;
  return (
    <div className="wn-news">
      {releases.map((r, i) => {
        const lead = r.features.find((f) => f.visual);
        return (
          <section key={r.id} className="wn-release" aria-labelledby={`rel-${r.id}`}>
            <div className="wn-release__rail" aria-hidden="true"><span className="wn-release__dot" data-fresh={fresh.has(r.id) ? '' : undefined} /></div>
            <div className="wn-release__body">
              <p className="wn-release__over">
                <span>{r.label} · {r.date}</span>
                {fresh.has(r.id) && <Status tone="accent" pill>Neu</Status>}
              </p>
              <h2 id={`rel-${r.id}`} className="wn-release__title">{r.title}</h2>
              {r.beforeAfter === 'fill' ? <BeforeAfter /> : lead?.visual && i < 2 && <FeatureVisual kind={lead.visual} />}
              <FeatureRows features={r.features} />
              <Fixes fixes={r.fixes} />
            </div>
          </section>
        );
      })}
      <p className="wn-news__end">Ältere Neuigkeiten gibt es nicht: {APPS[app].name} zeigt die letzten 90 Tage.</p>
    </div>
  );
}

// ------------------------------------------------------------------ "So entsteht der Text"
const KIND: Record<Commit['kind'], { icon: string; color: ChipColor; word: string }> = {
  feature: { icon: 'plus', color: 1, word: 'Neuerung' },
  fix: { icon: 'check', color: 3, word: 'Korrektur' },
  deps: { icon: 'package', color: 'neutral', word: 'Abhängigkeit, ausgeblendet' },
  internal: { icon: 'eyeOff', color: 'neutral', word: 'intern, ausgeblendet' },
};

function Pipeline({ total, hidden, out, runKey }: { total: number; hidden: number; out: string; runKey: string }) {
  const steps = [
    { icon: 'gitCommit', title: 'Commits', text: `${total} seit dem letzten Hinweis` },
    { icon: 'filter', title: 'Filter', text: `${hidden} intern ausgeblendet` },
    { icon: 'cpu', title: 'Modell', text: 'Haiku über llm-gateway' },
    { icon: 'checkCircle', title: 'Prüfen', text: 'Quellen, Länge, Wörter' },
    { icon: 'package', title: 'In der App', text: out },
  ];
  return (
    <ol className="wn-pipe" key={runKey} aria-label="Ablauf">
      {steps.map((s, i) => (
        <li key={s.title} style={{ '--i': i } as CSSProperties}>
          <IconChip icon={s.icon} color={i === 4 ? 'accent' : ((i % 4) + 1) as ChipColor} size="md" />
          <span className="wn-pipe__title">{s.title}</span>
          <span className="wn-pipe__text">{s.text}</span>
        </li>
      ))}
    </ol>
  );
}

function noteJson(r: Release, app: AppId): string {
  return JSON.stringify({
    id: r.id, app, label: r.label, date: '2026-12-18', lang: app === 'touren' ? ['de', 'en'] : ['de'],
    title: r.title, show: 'sheet',
    features: r.features.map((f) => ({ icon: f.icon, title: f.title, text: f.text, from: f.from })),
    fixes: r.fixes, edited: false,
  }, null, 2);
}

function TextPage({ desk, onApp }: { desk: boolean; onApp: (a: AppId) => void }) {
  const [caseId, setCaseId] = useState(() => localStorage.getItem('wn.app') ?? 'touren');
  const [tab, setTab] = useState('in');
  const [lang, setLang] = useState<'de' | 'en'>('de');
  const c = TEXT_CASES.find((t) => t.id === caseId)!;
  const release = c.release ? APPS[c.app].releases.find((r) => r.id === c.release)! : null;
  const total = c.commits.length + (c.moreCommits?.count ?? 0);
  const hidden = c.commits.filter((x) => x.kind === 'deps' || x.kind === 'internal').length + (c.moreCommits?.internal ?? 0);
  const input = (
    <div className="wn-col">
      <SectionHead title="Commits" count={total} hint={c.range} />
      <Group label="Commits" className="wn-commits">
        {c.commits.map((x) => {
          const k = KIND[x.kind];
          const off = x.kind === 'deps' || x.kind === 'internal';
          return (
            <Row key={x.hash} className={off ? 'wn-off' : undefined} title={x.subject} wrap
              subtitle={[<code key="h">{x.hash}</code>, x.to ? `→ ${x.to}` : k.word]}
              lead={<IconChip icon={k.icon} color={k.color} size="sm" />} />
          );
        })}
        {c.moreCommits && <Row title={`${c.moreCommits.count} weitere Commits`} subtitle={`${c.moreCommits.internal} davon intern, 3 Korrekturen an den neuen Funktionen`} lead={<IconChip icon="ellipsis" color="neutral" size="sm" />} />}
      </Group>
    </div>
  );
  const output = (
    <div className="wn-col">
      <SectionHead title="Hinweis in der App" hint={release ? (c.app === 'touren' ? 'Sprache wie im Profil' : 'Deutsch, wie die App') : undefined} />
      {release ? (
        <>
          {c.app === 'touren' && <Segment label="Sprache" small value={lang} onChange={setLang} options={[{ value: 'de', label: 'Deutsch' }, { value: 'en', label: 'English' }]} className="wn-lang" />}
          <div className="wn-preview"><NoteBody app={c.app} releases={[release]} en={c.app === 'touren' && lang === 'en'} /></div>
          <Disclosure title="whats-new.json" summary="So liegt der Eintrag im Repo und im Image" icon="file">
            <pre className="wn-json">{noteJson(release, c.app)}</pre>
          </Disclosure>
        </>
      ) : (
        <div className="wn-preview"><EmptyState icon="eyeOff" title="Kein Hinweis" text={c.why} /></div>
      )}
      <Disclosure title="Regeln fürs Modell" summary={`${MODEL_RULES.length} Regeln, gleich für alle Apps`} icon="sliders">
        <ol className="wn-rules">{MODEL_RULES.map((r) => <li key={r}>{r}</li>)}</ol>
      </Disclosure>
    </div>
  );
  return (
    <>
      <Segment label="Beispiel" value={caseId} onChange={(v) => { setCaseId(v); setLang('de'); onApp(TEXT_CASES.find((t) => t.id === v)!.app); }} options={TEXT_CASES.map((t) => ({ value: t.id, label: t.label }))} className="wn-cases" />
      <p className="wn-why">{c.why}</p>
      <StatBand items={[
        { label: 'Commits', value: String(total) },
        { label: c.deliveries > 1 ? 'Auslieferungen' : 'Auslieferung', value: String(c.deliveries) },
        { label: 'Neuerungen', value: String(release?.features.length ?? 0), tone: release ? 'positive' : undefined },
        { label: 'Ausgeblendet', value: String(hidden) },
      ]} />
      <Pipeline total={total} hidden={hidden} out={release ? `${release.features.length} Neuerungen, ${release.fixes.length} Korrekturen` : 'nichts, nur der Stand'} runKey={caseId} />
      {desk ? <div className="wn-split">{input}{output}</div> : (
        <>
          <Tabs label="Ansicht" value={tab} onChange={setTab} items={[{ id: 'in', label: 'Commits', count: total }, { id: 'out', label: 'Hinweis' }]} />
          {tab === 'in' ? input : output}
        </>
      )}
    </>
  );
}

// ------------------------------------------------------------------ the shell
export function App() {
  const [route, go] = useHashRoute();
  const [app, setApp] = useStored<AppId>('wn.app', 'touren', ['touren', 'vorrat', 'fotobuch']);
  const [dir, setDir] = useStored<Dir>('wn.dir', 'A', ['A', 'B', 'C']);
  const [missed, setMissed] = useStored<'1' | '2'>('wn.missed', '1', ['1', '2']);
  const [seenTick, setSeenTick] = useState(0);
  const seen = useMemo(() => readSeen(app), [app, seenTick]);
  const unseen = useMemo(() => unseenOf(app, seen), [app, seen]);
  const [sheet, setSheet] = useState(false);
  const [sheetReleases, setSheetReleases] = useState<Release[]>([]);
  const [draft, setDraft] = useState(false);
  const [more, setMore] = useState(false);
  const [fresh, setFresh] = useState<Set<string>>(new Set());
  const { titleRef, collapsed } = useLargeTitle();
  const bp = useBreakpoint();
  const desk = bp === 'desk' || bp === 'split' || bp === 'wide';
  const def = APPS[app];

  useEffect(() => { document.documentElement.dataset.brand = app; }, [app]);

  const markSeen = useCallback(() => {
    localStorage.setItem(SEEN_KEY + app, def.releases[0]!.id);
    setSeenTick((t) => t + 1);
  }, [app, def]);

  // A: the sheet opens on the start page once after an update (only with features; fixes never interrupt)
  const autoKey = useRef('');
  useEffect(() => {
    if (dir !== 'A' || route !== 'home' || unseen.length === 0 || draft || more) return undefined;
    const key = `${app}:${seen}:${seenTick}`;
    if (autoKey.current === key) return undefined;
    const id = setTimeout(() => { autoKey.current = key; setSheetReleases(unseen); setSheet(true); }, 450);
    return () => clearTimeout(id);
  }, [dir, route, unseen, app, seen, seenTick, draft, more]);

  const openSheet = () => { setSheetReleases(unseen.length ? unseen : def.releases.slice(0, 1)); setSheet(true); };
  const closeSheet = () => { setSheet(false); markSeen(); };
  const openNews = () => { setSheet(false); setMore(false); setDraft(false); go('news'); };
  // Opening the history marks everything seen; the releases that were new keep their "Neu" mark on this visit
  useEffect(() => {
    if (route !== 'news') return;
    if (unseen.length) { setFresh(new Set(unseen.map((r) => r.id))); markSeen(); }
  }, [route]); // eslint-disable-line react-hooks/exhaustive-deps

  const simulate = () => {
    const back = def.releases[Number(missed)];
    localStorage.setItem(SEEN_KEY + app, back ? back.id : 'old');
    autoKey.current = '';
    setFresh(new Set());
    setSeenTick((t) => t + 1);
    setDraft(false);
    go('home');
    toast(`${def.name} wurde aktualisiert`, { tone: 'success' });
  };

  const hasNew = unseen.length > 0;
  const dotLabel = hasNew ? `${unseen.length} ${unseen.length === 1 ? 'Update' : 'Updates'} mit Neuerungen` : '';
  const logo = <Logo label={def.name}><Icon name={def.icon} /></Logo>;
  const titles: Record<Route, string> = { home: def.tabs[0].label, list: def.tabs[1].label, news: 'Neuigkeiten', text: 'Aus Commits' };
  const title = titles[route];

  const tabs: TabItem[] = def.tabs.map((t) => ({ id: t.id, label: t.label, icon: t.icon, onClick: () => go(t.id) }));
  const tiles: MoreTile[] = [
    { id: 'news', label: 'Neuigkeiten', icon: 'bell', badge: hasNew ? { count: 1, label: dotLabel, dot: true } : undefined, onClick: openNews },
    { id: 'text', label: 'Aus Commits', icon: 'sparkle', onClick: () => { setMore(false); go('text'); } },
    { id: 'settings', label: 'Einstellungen', icon: 'settings', onClick: () => toast('Im Entwurf nicht ausgebaut') },
    { id: 'help', label: 'Hilfe', icon: 'help', onClick: () => toast('Im Entwurf nicht ausgebaut') },
  ];
  const fromMore = route === 'news' || route === 'text';

  const draftButton = <Button variant="secondary" size="small" icon="sliders" onClick={() => setDraft(true)}>Richtung {dir}</Button>;
  const profile = (
    <HeadButton label={hasNew ? `Profil und Mehr, ${dotLabel}` : 'Profil und Mehr'} onClick={() => setMore(true)} badge={dir === 'B' && hasNew ? { count: unseen.length, label: dotLabel } : undefined}>
      <Avatar name="Mara Keller" />
    </HeadButton>
  );
  // Phone: the draft switch only on the app's own tabs (the longer titles of the other pages need the room)
  const headActions = desk ? draftButton : <>{!fromMore && draftButton}{profile}</>;

  let body: ReactNode;
  if (route === 'home') {
    body = (
      <>
        {dir === 'C' && hasNew && <InlineCard key={`${app}-${seen}`} app={app} releases={unseen} onOpen={openSheet} onDismiss={markSeen} />}
        <Home app={app} />
      </>
    );
  } else if (route === 'list') body = <List app={app} />;
  else if (route === 'news') body = <News app={app} fresh={fresh} />;
  else body = <TextPage desk={desk} onApp={setApp} />;

  return (
    <>
      <AppShell
        topBar={<TopBar title={title} collapsed={collapsed} />}
        nav={<TabBar label="Navigation" items={tabs} current={fromMore ? null : route} more={{ label: 'Mehr', icon: 'grid', onClick: () => setMore(true), active: fromMore, badge: dir === 'B' && hasNew ? { count: 1, label: dotLabel, dot: true } : undefined }} />}
        sidebar={(
          <Sidebar label="Seiten" brand={{ logo, name: def.name }}
            sections={[
              { id: 'app', items: [
                ...def.tabs.map((t) => ({ id: t.id, label: t.label, icon: t.icon, current: route === t.id, onClick: () => go(t.id) })),
                { id: 'news', label: 'Neuigkeiten', icon: 'bell', current: route === 'news', onClick: openNews, ...(hasNew ? { dot: { label: dotLabel, tone: 'accent' as const } } : {}) },
              ] },
              { id: 'draft', title: 'Entwurf', items: [
                ...DIRS.map((d) => ({ id: `dir-${d.id}`, label: `${d.id} · ${d.short}`, icon: d.id === dir ? 'checkCircle' : 'arrowRight', current: false, onClick: () => { setDir(d.id); go('home'); } })),
                { id: 'text', label: 'Aus Commits', icon: 'sparkle', current: route === 'text', onClick: () => go('text') },
                { id: 'sim', label: 'Update simulieren', icon: 'refresh', onClick: simulate },
              ] },
            ]}
            foot={<SidebarProfile name="Mara Keller" detail="Profil und Anzeige" onClick={() => setDraft(true)} />} />
        )}
        mainProps={{ id: 'main-content', tabIndex: -1, className: 'no-pan-x' }}
      >
        <LargeTitle ref={titleRef} title={title} logo={logo} actions={headActions} />
        <div className="ds-content" key={`${app}-${route}`}>{body}</div>
      </AppShell>

      <NoteSheet open={sheet} app={app} releases={sheetReleases} onClose={closeSheet} onHistory={() => { markSeen(); openNews(); }} />

      <MoreSheet open={more} onClose={() => setMore(false)} title="Mehr" closeLabel="Schliessen" tiles={tiles}
        top={hasNew ? (
          <Group label="Neu">
            <Row title={`Neu in ${def.name}`} subtitle={unseen[0]!.title} lead={<AppMark app={app} size="md" />} unread chevron onClick={openNews} />
          </Group>
        ) : undefined} />

      <Sheet open={draft} onClose={() => setDraft(false)} title="Entwurf: Was ist neu" closeLabel="Schliessen" tall
        foot={<Button variant="primary" block icon="refresh" onClick={simulate}>Update simulieren</Button>}>
        <div className="wn-draft">
          <SectionHead title="Richtung" />
          <Group choice={{ value: dir, onChange: (v) => { setDir(v as Dir); }, label: 'Richtung' }}>
            {DIRS.map((d) => <Row key={d.id} option={d.id} title={`${d.id} · ${d.name}`} subtitle={d.line} subtitleWrap />)}
          </Group>
          <SectionHead title="App" />
          <Segment label="App" value={app} onChange={(v) => setApp(v)} options={(Object.keys(APPS) as AppId[]).map((id) => ({ value: id, label: APPS[id].name }))} />
          <SectionHead title="Verpasste Updates" hint="Zwei verpasste Updates kommen in einem Hinweis" />
          <Segment label="Verpasste Updates" value={missed} onChange={setMissed} options={[{ value: '1', label: '1 Update' }, { value: '2', label: '2 Updates' }]} />
          <SectionHead title="Mehr dazu" />
          <Group>
            <Row title="Aus Commits" subtitle="Commits, Filter, Modell, Ergebnis" lead={<IconChip icon="sparkle" color={1} />} chevron onClick={() => { setDraft(false); go('text'); }} />
            <Row title="Neuigkeiten" subtitle="Verlauf der letzten Updates" lead={<IconChip icon="bell" color={2} />} chevron onClick={openNews} />
          </Group>
          <ButtonRow align="start"><Button variant="quiet" onClick={() => { markSeen(); setDraft(false); toast('Als gelesen markiert'); }}>Alles als gelesen markieren</Button></ButtonRow>
        </div>
      </Sheet>
      <Toasts label="Meldungen" />
    </>
  );
}
