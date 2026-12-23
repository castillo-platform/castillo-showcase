// Small visuals for a feature: real figures drawn with the module's own parts (Spark, Progress,
// Initials, CalendarLead), never decoration. Invented values only.
import { useEffect, useState } from 'react';
import { Spark, Progress, Initials, CalendarLead, IconChip, Icon, Segment, Group, Row, Status } from './foundation/Design.js';
import type { Visual } from './data.js';

const nf = new Intl.NumberFormat('de-CH', { maximumFractionDigits: 1 });
const PROFILE = [612, 640, 701, 768, 820, 905, 980, 1046, 1098, 1172, 1220, 1252, 1236, 1190, 1121, 1040, 968, 901, 842, 760, 702, 655, 621, 612];

function Figs({ items }: { items: { label: string; value: string }[] }) {
  return (
    <dl className="wn-figs">
      {items.map((it) => <div key={it.label}><dt>{it.label}</dt><dd>{it.value}</dd></div>)}
    </dl>
  );
}

/** A flat landscape as a photo stand-in (shapes in the data colours, no gradient). */
export function Scene({ variant = 1 }: { variant?: 1 | 2 | 3 | 4 }) {
  const sky = ['var(--wn-sky-1)', 'var(--wn-sky-2)', 'var(--wn-sky-3)', 'var(--wn-sky-4)'][variant - 1];
  return (
    <svg className="wn-scene" viewBox="0 0 120 90" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <rect width="120" height="90" fill={sky} />
      <circle cx={variant % 2 ? 92 : 28} cy="24" r="9" fill="var(--wn-sun)" />
      <path d={variant > 2 ? 'M0 70 L30 38 L52 58 L78 30 L120 66 V90 H0Z' : 'M0 66 L26 44 L48 60 L82 28 L120 62 V90 H0Z'} fill="var(--wn-hill-1)" />
      <path d="M0 78 Q40 64 70 76 T120 74 V90 H0Z" fill="var(--wn-hill-2)" />
    </svg>
  );
}

function Offline() {
  // A second download runs while the sheet is open: the wait is visible (laden-sichtbar)
  const [mb, setMb] = useState(9);
  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) { setMb(35); return undefined; }
    const id = setInterval(() => setMb((v) => (v >= 35 ? 35 : v + 2)), 260);
    return () => clearInterval(id);
  }, []);
  return (
    <div className="wn-offline">
      <div className="wn-offline__row">
        <IconChip icon="mountain" color={1} />
        <div className="wn-offline__text">
          <span className="wn-offline__title">Runde am Hirschsee</span>
          <Progress value={38} max={38} tone="positive" label="Runde am Hirschsee geladen" text={<><span>Auf dem Handy</span><span>38 MB</span></>} />
        </div>
      </div>
      <div className="wn-offline__row">
        <IconChip icon="mountain" color={2} />
        <div className="wn-offline__text">
          <span className="wn-offline__title">Gratweg am Rabenkopf</span>
          <Progress value={mb} max={35} label="Gratweg am Rabenkopf lädt" text={<><span>{mb >= 35 ? 'Auf dem Handy' : 'Lädt …'}</span><span>{mb} von 35 MB</span></>} />
        </div>
      </div>
    </div>
  );
}

export function FeatureVisual({ kind, compact }: { kind: Visual; compact?: boolean }) {
  switch (kind) {
    case 'elevation':
      return (
        <div className="wn-visual" data-kind="elevation">
          <div className="wn-visual__cap"><span>Runde am Hirschsee</span><span className="wn-muted">{'14.2\u00a0km'}</span></div>
          <Spark className="wn-elev" values={PROFILE} area dot={false} label="Höhenprofil: von 612 auf 1’252 m und zurück" />
          {!compact && <Figs items={[{ label: 'Aufstieg', value: '↑ 640\u00a0m' }, { label: 'Abstieg', value: '↓ 640\u00a0m' }, { label: 'Gehzeit', value: '4:50 h' }]} />}
        </div>
      );
    case 'offline':
      return <div className="wn-visual" data-kind="offline"><Offline /></div>;
    case 'fill':
      return (
        <div className="wn-visual" data-kind="fill">
          <Progress value={1.2} max={2} label="Mehl" text={<><span>Mehl</span><span>{nf.format(1.2)}{'\u00a0von 2\u00a0kg'}</span></>} />
          <Progress value={0.4} max={2} tone="negative" label="Reis, auf der Einkaufsliste" text={<><span>Reis</span><span>{nf.format(0.4)}{'\u00a0von 2\u00a0kg'}</span></>} />
          {!compact && <Progress value={0.3} max={1} tone="warning" label="Olivenöl" text={<><span>Olivenöl</span><span>{nf.format(0.3)}{'\u00a0von 1\u00a0l'}</span></>} />}
        </div>
      );
    case 'album':
      return (
        <div className="wn-visual wn-album" data-kind="album">
          <span className="wn-faces" aria-hidden="true">
            {['Mara Keller', 'Jonas Brandt', 'Elif Aydin', 'Till Roth'].map((n, i) => <Initials key={n} name={n} fill={`var(--ds-color-data-${i + 1})`} on="var(--ds-color-text-on-color)" />)}
          </span>
          <div className="wn-album__text"><span className="wn-strong">Sommer am See</span><span className="wn-muted">{'4 Personen · 312\u00a0Fotos'}</span></div>
        </div>
      );
    case 'stack':
      return (
        <div className="wn-visual wn-stackvis" data-kind="stack">
          <span className="wn-stack" aria-hidden="true">
            <span className="wn-stack__card"><Scene variant={3} /></span>
            <span className="wn-stack__card"><Scene variant={3} /></span>
            <span className="wn-stack__card"><Scene variant={3} /></span>
            <span className="wn-stack__count">10</span>
          </span>
          <div className="wn-album__text"><span className="wn-strong">10 Serienbilder, 1 Stapel</span><span className="wn-muted">Oben das schärfste Bild</span></div>
        </div>
      );
    case 'share':
      return (
        <div className="wn-visual wn-sharevis" data-kind="share">
          <IconChip icon="share" color={4} />
          <div className="wn-album__text"><span className="wn-strong">Runde am Hirschsee</span><span className="wn-muted">Link gilt 14 Tage · 3 Mal geöffnet</span></div>
        </div>
      );
    case 'photos':
      return (
        <div className="wn-visual" data-kind="photos">
          <svg className="wn-route" viewBox="0 0 300 80" aria-hidden="true">
            <path d="M10 60 C 60 10, 110 70, 160 34 S 250 14, 290 50" />
            {[[52, 31], [128, 50], [204, 24], [272, 40]].map(([x, y]) => <circle key={x} cx={x} cy={y} r="7" />)}
          </svg>
          <div className="wn-visual__cap"><span>4 Fotos auf 9.8 km</span><Icon name="image" /></div>
        </div>
      );
    case 'expiry':
      return (
        <div className="wn-visual wn-sharevis" data-kind="expiry">
          <CalendarLead month="Dez" day="21" label="21. Dezember" />
          <div className="wn-album__text"><span className="wn-strong">Joghurt nature, 2 Becher</span><span className="wn-muted">Meldung am 18. Dezember</span></div>
        </div>
      );
    default:
      return null;
  }
}

/** Vorrat 0.31: the same list before and after (history page). */
export function BeforeAfter() {
  const [side, setSide] = useState<'before' | 'after'>('after');
  return (
    <div className="wn-ba">
      <Segment label="Vergleich" value={side} onChange={setSide} options={[{ value: 'before', label: 'Vorher' }, { value: 'after', label: 'Nachher' }]} />
      <div className="wn-ba__frame">
        {side === 'before' ? (
          <Group label="Vorrat vorher">
            <Row title="Mehl" lead={<IconChip icon="wheat" color={5} />} end={<Status tone="positive" icon="checkCircle">Da</Status>} />
            <Row title="Reis" lead={<IconChip icon="soup" color={6} />} end={<Status tone="positive" icon="checkCircle">Da</Status>} />
            <Row title="Olivenöl" lead={<IconChip icon="flask" color={2} />} end={<Status tone="positive" icon="checkCircle">Da</Status>} />
          </Group>
        ) : (
          <div className="wn-fillbox"><FeatureVisual kind="fill" /></div>
        )}
      </div>
    </div>
  );
}
