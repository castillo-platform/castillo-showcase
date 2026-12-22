// Entwurf dreier Bausteine fürs Fundament: WorkPlan, ApprovalCard, ChangeList.
// Sie zeigen nur, was die App ihnen gibt (Zustand, Texte); Ablauf und Zeit gehören der App.
import { useId, useState, type ReactNode } from 'react';
import { Button, Icon, KeyValue, Status } from './foundation/Design.js';

export type StepState = 'open' | 'running' | 'done' | 'failed' | 'skipped';
export interface PlanStep { id: string; title: string; state: StepState; result?: string; problem?: string }
export type PlanState = 'proposed' | 'running' | 'stopping' | 'stopped' | 'failed' | 'done';

const STEP_WORD: Record<StepState, string> = { open: 'offen', running: 'läuft', done: 'erledigt', failed: 'fehlgeschlagen', skipped: 'übersprungen' };
const PLAN_STATUS: Record<PlanState, { text: string; tone?: 'accent' | 'positive' | 'negative' }> = {
  proposed: { text: 'Vorschlag' }, running: { text: 'Läuft', tone: 'accent' }, stopping: { text: 'Stoppt', tone: 'accent' },
  stopped: { text: 'Gestoppt' }, failed: { text: 'Hängt', tone: 'negative' }, done: { text: 'Erledigt', tone: 'positive' },
};

function Mark({ state, n }: { state: StepState; n: number }) {
  return (
    <span className="ki-mark" data-state={state} aria-hidden="true">
      {state === 'done' ? <Icon name="check" /> : state === 'failed' ? <Icon name="alert" /> : state === 'skipped' ? <Icon name="minus" /> : state === 'open' ? n : null}
    </span>
  );
}

/** Ein Plan der KI: erst freigeben, dann läuft er in derselben Karte. */
export function WorkPlan({ title, note, steps, state, compact, actions, foot }: {
  title: string; note: string; steps: PlanStep[]; state: PlanState; compact?: boolean;
  /** Der Text unten links (Schritt 3 von 5, Grund, Ergebnis). */
  foot: ReactNode; actions: ReactNode;
}) {
  const id = useId();
  // Zugeklappt: fertig oder schlank. Wer selbst auf- oder zuklappt, behält das bis zum nächsten Zustand.
  const folds = state === 'done' || (compact && state !== 'proposed');
  const [own, setOwn] = useState<{ for: string; open: boolean } | null>(null);
  const key = folds ? `${state === 'done'}` : '';
  const open = !folds || (own?.for === key && own.open);
  const now = steps.find((s) => s.state === 'running' || s.state === 'failed') ?? steps.find((s) => s.state === 'open');
  const finished = steps.filter((s) => s.state === 'done' || s.state === 'skipped').length;
  const status = PLAN_STATUS[state];
  return (
    <section className="ki-card" aria-labelledby={`${id}-t`} data-state={state}>
      <header className="ki-head">
        <h2 id={`${id}-t`}>{title}</h2>
        <Status pill tone={status.tone}>{status.text}</Status>
        <p>{note}</p>
      </header>
      {folds && (
        <>
          {state !== 'done' && (
            <div className="ki-bar" role="progressbar" aria-label="Fortschritt" aria-valuemin={0} aria-valuemax={steps.length} aria-valuenow={finished}>
              <span style={{ transform: `scaleX(${finished / steps.length})` }} />
            </div>
          )}
          <button type="button" className="ki-fold" aria-expanded={open} aria-controls={`${id}-s`} onClick={() => setOwn({ for: key, open: !open })}>
            <span>{state === 'done' ? `${steps.length} Schritte ansehen` : now ? now.title : 'Schritte'}</span>
            <Icon name="chevD" />
          </button>
        </>
      )}
      <div className="ki-steps-wrap" data-open={open ? '' : undefined} id={`${id}-s`} inert={!open || undefined}>
        <ol className="ki-steps">
          {steps.map((s, i) => (
            <li key={s.id} data-state={s.state} aria-current={s.state === 'running' ? 'step' : undefined}>
              <Mark state={s.state} n={i + 1} />
              <span className="ki-step__t">{s.title}<span className="ds-sr">, {STEP_WORD[s.state]}</span></span>
              {s.result && <span className="ki-step__r">{s.result}</span>}
              {s.problem && <span className="ki-step__p">{s.problem}</span>}
            </li>
          ))}
        </ol>
      </div>
      <footer className="ki-foot"><span aria-live="polite">{foot}</span><div>{actions}</div></footer>
    </section>
  );
}

export type ApprovalState = 'waiting' | 'checking' | 'running' | 'done' | 'failed' | 'expired' | 'declined';

/** Eine Freigabe: warum gefragt wird, was genau passiert, bis wann sie gilt. */
export function ApprovalCard({ why, title, facts, effect, state, outcome, actions }: {
  why: string; title: string; facts: Array<{ label: string; value: ReactNode }>; effect: string;
  state: ApprovalState; outcome: { icon: string; text: string; tone?: 'positive' | 'negative' | 'warning' }; actions: ReactNode;
}) {
  const id = useId();
  const over = state === 'done' || state === 'declined';
  return (
    <section className="ki-card" aria-labelledby={`${id}-t`} data-state={state} aria-busy={state === 'running' || state === 'checking' || undefined}>
      <p className="ki-why"><Icon name="info" /><span>{why}</span></p>
      <header className="ki-head ki-head--ask"><h2 id={`${id}-t`}>{title}</h2></header>
      <div className="ki-facts" data-off={state === 'expired' || over ? '' : undefined}><KeyValue dense items={facts} /></div>
      {!over && <p className="ki-effect">{effect}</p>}
      <div className="ki-outcome" data-tone={outcome.tone} aria-live="polite"><Icon name={outcome.icon} /><span>{outcome.text}</span></div>
      {actions && <div className="ki-buttons">{actions}</div>}
    </section>
  );
}

export interface Change { id: string; title: string; amount: string; from: string; to: string; reason: string; unsure?: boolean }

/** Eine Zeile einer Sammeländerung: an oder abgewählt, alt und neu, der Grund darunter. */
export function ChangeRow({ change: c, on, onToggle, hideTo }: { change: Change; on: boolean; onToggle: () => void; hideTo?: boolean }) {
  return (
    <li>
      <button type="button" className="ki-change" role="checkbox" aria-checked={on} onClick={onToggle}>
        <span className="ki-box" aria-hidden="true"><Icon name="check" /></span>
        <span className="ki-change__t">{c.title}</span>
        <span className="ki-change__a">{c.amount}</span>
        <span className="ki-change__c">
          {hideTo ? <>bisher {c.from}</> : <><span className="ds-sr">von </span><s>{c.from}</s><Icon name="arrowRight" /><span className="ds-sr">zu </span><strong>{c.to}</strong></>}
        </span>
        <span className="ki-change__r">{c.reason}</span>
      </button>
    </li>
  );
}

export { Button };
