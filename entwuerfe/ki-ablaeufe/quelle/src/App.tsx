import { useEffect, useMemo, useRef, useState } from 'react';
import { AppShell } from './foundation/AppShell.js';
import { TopBar, LargeTitle, useLargeTitle } from './foundation/DesignShell.js';
import { ActionBar, Button, Chip, ChipRow, SectionHead, Segment, TextAction, Toasts, EmptyState } from './foundation/Design.js';
import { toast } from './foundation/toast.js';
import { ApprovalCard, ChangeRow, WorkPlan, type ApprovalState, type Change, type PlanState, type PlanStep } from './Ki.js';

type View = 'plan' | 'freigabe' | 'aenderungen';
const params = new URLSearchParams(location.search);

// ---------- Plan ----------
const STEPS = [
  ['Freie Tage suchen', '7 Tage'],
  ['Unterkünfte vergleichen', '3 Angebote'],
  ['Packliste anpassen', '24 Dinge'],
  ['Ferienmappe anlegen', '5 Dokumente'],
  ['Aufgaben anlegen', '4 Aufgaben'],
] as const;
interface Run { state: PlanState; at: number; skipped: number[] }
const START: Run = { state: 'proposed', at: 0, skipped: [] };
const JUMP: Record<string, Run> = {
  proposed: START, running: { state: 'running', at: 2, skipped: [] }, stopped: { state: 'stopped', at: 3, skipped: [] },
  failed: { state: 'failed', at: 3, skipped: [] }, done: { state: 'done', at: 5, skipped: [] },
};

function PlanView() {
  const [run, setRun] = useState<Run>(JUMP[params.get('zustand') ?? ''] ?? START);
  const [look, setLook] = useState<'voll' | 'schlank'>(params.get('form') === 'schlank' ? 'schlank' : 'voll');
  // Der Schritt läuft im Entwurf 1,8 Sekunden; ein Stopp wartet auf sein Ende, wie in der App
  useEffect(() => {
    if (run.state !== 'running' && run.state !== 'stopping') return;
    const timer = setTimeout(() => setRun((r) => {
      const at = r.at + 1;
      return { ...r, at, state: at >= STEPS.length ? 'done' : r.state === 'stopping' ? 'stopped' : 'running' };
    }), 1800);
    return () => clearTimeout(timer);
  }, [run.at, run.state]);

  const steps: PlanStep[] = STEPS.map(([title, result], i) => {
    const skipped = run.skipped.includes(i);
    const state = skipped ? 'skipped' : i < run.at ? 'done' : i > run.at ? 'open' : run.state === 'failed' ? 'failed' : run.state === 'running' || run.state === 'stopping' ? 'running' : 'open';
    return { id: String(i), title, state, result: skipped ? 'ausgelassen' : state === 'done' ? result : undefined, problem: state === 'failed' ? 'Paper hat nicht geantwortet. Die Mappe ist noch nicht angelegt.' : undefined };
  });
  const n = Math.min(run.at + 1, STEPS.length);
  const go = (patch: Partial<Run>) => setRun((r) => ({ ...r, ...patch }));
  const done = STEPS.length - run.skipped.length;
  const foot = {
    proposed: 'Es passiert nichts, bis du startest', running: `Schritt ${n} von ${STEPS.length}`, stopping: `Schritt ${n} läuft noch zu Ende`,
    stopped: `${run.at} von ${STEPS.length} erledigt`, failed: `Schritt ${n} von ${STEPS.length} hängt`, done: run.skipped.length ? `${done} erledigt, ${run.skipped.length} ausgelassen` : 'Alles erledigt in 42 s',
  }[run.state];
  const actions = {
    proposed: <><Button variant="text" onClick={() => toast('Vorschlag verworfen', { undo: () => {} })}>Verwerfen</Button><Button variant="primary" onClick={() => go({ state: 'running' })}>Starten</Button></>,
    running: <Button onClick={() => go({ state: 'stopping' })}>Stoppen</Button>,
    stopping: <Button disabled>Stoppt …</Button>,
    stopped: <Button variant="primary" onClick={() => go({ state: 'running' })}>Weitermachen</Button>,
    failed: <><Button variant="text" onClick={() => setRun((r) => ({ skipped: [...r.skipped, r.at], at: r.at + 1, state: 'running' }))}>Auslassen</Button><Button variant="primary" onClick={() => go({ state: 'running' })}>Nochmals</Button></>,
    done: <Button onClick={() => toast('Hier öffnet sich die Ferienmappe')}>Mappe öffnen</Button>,
  }[run.state];
  return (
    <>
      <p className="ki-intro">Omni schlägt einen Plan vor. Nach dem Start zeigt dieselbe Karte, wie weit er ist.</p>
      <WorkPlan title="Ferienwoche im Südtirol vorbereiten" note="5 Schritte, nur in Omni und Paper. Gebucht wird nichts." steps={steps} state={run.state} compact={look === 'schlank'} foot={foot} actions={actions} />
      <Demo>
        <ChipRow label="Zustand" wrap single>
          {([['proposed', 'Vorschlag'], ['running', 'Läuft'], ['stopped', 'Gestoppt'], ['failed', 'Hängt'], ['done', 'Erledigt']] as const).map(([id, label]) => <Chip key={id} selected={run.state === id} onClick={() => setRun(JUMP[id]!)}>{label}</Chip>)}
        </ChipRow>
        <Segment label="Darstellung" value={look} onChange={setLook} options={[{ value: 'voll', label: 'A Alle Schritte' }, { value: 'schlank', label: 'B Nur aktueller' }]} />
      </Demo>
    </>
  );
}

// ---------- Freigabe ----------
function ApprovalView() {
  const [state, setState] = useState<ApprovalState>((params.get('zustand') as ApprovalState) || 'waiting');
  useEffect(() => {
    if (state !== 'running' && state !== 'checking') return;
    const timer = setTimeout(() => setState(state === 'running' ? 'done' : 'waiting'), 1600);
    return () => clearTimeout(timer);
  }, [state]);
  const outcome = {
    waiting: { icon: 'clock', text: 'Gilt bis heute, 18:00. Danach wird nichts gesendet.' },
    checking: { icon: 'refresh', text: 'Omni prüft, ob der Termin noch frei ist …' },
    running: { icon: 'send', text: 'Wird gesendet …' },
    done: { icon: 'checkCircle', text: 'Gesendet um 14:32. Der Termin steht im Kalender.', tone: 'positive' as const },
    failed: { icon: 'alert', text: 'Nicht gesendet, der Mailserver hat nicht geantwortet.', tone: 'negative' as const },
    expired: { icon: 'clock', text: 'Um 18:00 abgelaufen. Es wurde nichts gesendet.', tone: 'warning' as const },
    declined: { icon: 'xCircle', text: 'Abgelehnt. Es wurde nichts gesendet.' },
  }[state];
  const send = () => setState('running');
  const actions = {
    waiting: <><Button onClick={() => setState('declined')}>Ablehnen</Button><Button variant="primary" onClick={send}>E-Mail senden</Button></>,
    checking: <><Button disabled>Ablehnen</Button><Button variant="primary" busy>E-Mail senden</Button></>,
    running: <><Button disabled>Ablehnen</Button><Button variant="primary" busy>E-Mail senden</Button></>,
    failed: <><Button onClick={() => setState('declined')}>Ablehnen</Button><Button variant="primary" onClick={send}>Nochmals senden</Button></>,
    expired: <><Button onClick={() => setState('declined')}>Verwerfen</Button><Button variant="primary" onClick={() => setState('checking')}>Neu prüfen</Button></>,
    declined: <Button onClick={() => setState('waiting')}>Doch nochmals ansehen</Button>,
    done: null,
  }[state];
  return (
    <>
      <p className="ki-intro">Omni fragt, bevor etwas nach draussen geht. Die Karte sagt, was genau passiert.</p>
      <ApprovalCard why="Die letzte Wartung ist 13 Monate her, empfohlen sind 12." title="Wartungstermin bei Acme Heiztechnik bestätigen?" state={state} outcome={outcome} actions={actions}
        effect="Omni schickt eine E-Mail. Das lässt sich nicht zurückholen."
        facts={[{ label: 'Termin', value: 'Di, 12. Januar 2027, 08:30' }, { label: 'Kosten', value: 'CHF 240.00' }, { label: 'Geht an', value: 'service@example.org' }]} />
      <Demo>
        <ChipRow label="Zustand" wrap single>
          {([['waiting', 'Wartet'], ['running', 'Sendet'], ['done', 'Gesendet'], ['failed', 'Fehlgeschlagen'], ['expired', 'Abgelaufen'], ['declined', 'Abgelehnt']] as const).map(([id, label]) => <Chip key={id} selected={state === id} onClick={() => setState(id)}>{label}</Chip>)}
        </ChipRow>
      </Demo>
    </>
  );
}

// ---------- Sammeländerung ----------
const CHANGES: Change[] = [
  { id: 'a', title: 'Acme Markt', amount: '−84.60', from: 'Sonstiges', to: 'Lebensmittel', reason: '14 frühere Buchungen gleich' },
  { id: 'b', title: 'Hofladen Beispiel', amount: '−31.20', from: 'Sonstiges', to: 'Lebensmittel', reason: '3 frühere Buchungen gleich' },
  { id: 'c', title: 'Acme Bahn', amount: '−56.00', from: 'Freizeit', to: 'Mobilität', reason: 'Billett, 9 frühere Buchungen gleich' },
  { id: 'd', title: 'Velo Muster', amount: '−120.00', from: 'Einkaufen', to: 'Mobilität', reason: 'Beleg nennt Service und Bremsen' },
  { id: 'e', title: 'Muster Apotheke', amount: '−18.90', from: 'Lebensmittel', to: 'Gesundheit', reason: '6 frühere Buchungen gleich' },
  { id: 'f', title: 'Kartenzahlung 4711', amount: '−49.00', from: 'Sonstiges', to: 'Freizeit', reason: 'Nur der Betrag passt zu einem Abo', unsure: true },
  { id: 'g', title: 'Acme Online', amount: '−212.35', from: 'Sonstiges', to: 'Haushalt', reason: 'Kein Beleg gefunden', unsure: true },
];
const SURE = CHANGES.filter((c) => !c.unsure).map((c) => c.id);

function useChanges() {
  const [picked, setPicked] = useState<ReadonlySet<string>>(new Set(SURE));
  const [taken, setTaken] = useState<ReadonlySet<string>>(new Set());
  const left = CHANGES.filter((c) => !taken.has(c.id));
  const chosen = left.filter((c) => picked.has(c.id));
  const toggle = (ids: string[], on?: boolean) => setPicked((s) => {
    const next = new Set(s);
    for (const id of ids) if (on ?? !next.has(id)) next.add(id); else next.delete(id);
    return next;
  });
  const take = () => {
    const before = taken;
    setTaken(new Set([...taken, ...chosen.map((c) => c.id)]));
    toast(chosen.length === 1 ? '1 Buchung umsortiert' : `${chosen.length} Buchungen umsortiert`, { undo: () => setTaken(before) });
  };
  return { picked, left, chosen, toggle, take, reset: () => { setTaken(new Set()); setPicked(new Set(SURE)); } };
}

function ChangesView({ m }: { m: ReturnType<typeof useChanges> }) {
  const [look, setLook] = useState<'zeilen' | 'gruppen'>(params.get('form') === 'gruppen' ? 'gruppen' : 'zeilen');
  const sure = m.left.filter((c) => !c.unsure);
  const unsure = m.left.filter((c) => c.unsure);
  const block = (title: string, list: Change[], hideTo = false, hint?: string) => {
    if (!list.length) return null;
    const ids = list.map((c) => c.id);
    const all = ids.every((id) => m.picked.has(id));
    return (
      <section key={title}>
        <SectionHead title={title} count={list.length} hint={hint} action={<TextAction onClick={() => m.toggle(ids, !all)}>{all ? 'Keine' : 'Alle'}</TextAction>} />
        <div className="ki-card"><ul className="ki-changes">{list.map((c) => <ChangeRow key={c.id} change={c} hideTo={hideTo} on={m.picked.has(c.id)} onToggle={() => m.toggle([c.id])} />)}</ul></div>
      </section>
    );
  };
  return (
    <>
      <p className="ki-intro">Finance schlägt neue Kategorien vor. Unsichere sind nicht vorgewählt.</p>
      {m.left.length === 0 && <EmptyState icon="checkCircle" title="Alles sortiert" text="Es gibt keine Vorschläge mehr." action={<Button onClick={m.reset}>Von vorn</Button>} />}
      {look === 'zeilen' ? block('Vorgeschlagen', sure) : [...new Set(sure.map((c) => c.to))].map((to) => block(to, sure.filter((c) => c.to === to), true))}
      {block('Bitte prüfen', unsure)}
      <Demo>
        <Segment label="Darstellung" value={look} onChange={setLook} options={[{ value: 'zeilen', label: 'A Zeile für Zeile' }, { value: 'gruppen', label: 'B Nach Kategorie' }]} />
      </Demo>
    </>
  );
}

function Demo({ children }: { children: React.ReactNode }) {
  return <div className="ki-demo"><p>Nur im Entwurf: umschalten und vergleichen</p>{children}</div>;
}

export function App() {
  const [view, setView] = useState<View>((params.get('sicht') as View) || 'plan');
  const { titleRef, collapsed } = useLargeTitle();
  const changes = useChanges();
  const brand = view === 'aenderungen' ? 'finance' : 'omni';
  useMemo(() => { document.documentElement.dataset.brand = brand; }, [brand]);
  const main = useRef<HTMLElement>(null);
  const change = (v: View) => { setView(v); main.current?.scrollTo(0, 0); };
  const n = changes.chosen.length;
  return (
    <>
      <AppShell topBar={<TopBar title="KI-Abläufe" collapsed={collapsed} />} mainProps={{ id: 'main-content', tabIndex: -1, className: 'no-pan-x', ref: main }}
        footer={view === 'aenderungen' && changes.left.length > 0 ? <ActionBar><Button variant="primary" disabled={n === 0} onClick={changes.take}>{n === 0 ? 'Nichts ausgewählt' : n === 1 ? '1 Änderung übernehmen' : `${n} Änderungen übernehmen`}</Button></ActionBar> : undefined}>
        <LargeTitle ref={titleRef} title="KI-Abläufe" />
        <div className="ds-content">
          <div className="ki-page">
            <Segment label="Baustein" value={view} onChange={change} options={[{ value: 'plan', label: 'Plan' }, { value: 'freigabe', label: 'Freigabe' }, { value: 'aenderungen', label: 'Änderungen' }]} />
            {view === 'plan' ? <PlanView /> : view === 'freigabe' ? <ApprovalView /> : <ChangesView m={changes} />}
          </div>
        </div>
      </AppShell>
      <Toasts label="Meldungen" />
    </>
  );
}
