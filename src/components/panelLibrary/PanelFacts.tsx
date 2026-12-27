import type { PanelEntry } from '../../lib/cabling/panelLibrary/catalog';
import { useUnits } from '../../store/appSettingsStore';
import { formatWeight } from '../../lib/units';

const USE_TEXT: Record<string, string> = { in: 'Indoor', out: 'Outdoor', 'in, out': 'Indoor, outdoor' };

/** Every fact of the highlighted panel; what no document gives reads "not stated". */
export default function PanelFacts({ entry }: { entry: PanelEntry }) {
  const units = useUnits();
  const both = (a: number | null, b: number | null, unit: string) =>
    a === null || b === null ? null : `${a} x ${b} ${unit}`;
  const one = (value: number | null, unit: string) => (value === null ? null : `${value} ${unit}`);
  const chain =
    entry.chain230 === null && entry.chain120 === null
      ? null
      : `${entry.chain230 ?? '-'} / ${entry.chain120 ?? '-'} (${entry.chainVolts})`;
  const facts: [string, string | null][] = [
    ...(entry.version ? [['Version', entry.version] as [string, string]] : []),
    ['Size', both(entry.widthMm, entry.heightMm, 'mm')],
    ['Resolution', both(entry.resX, entry.resY, 'px')],
    ['Pitch', one(entry.pitchMm, 'mm')],
    ['Weight', entry.weightKg === null ? null : formatWeight(entry.weightKg, units)],
    ['Max power', one(entry.maxW, 'W')],
    ['Average', one(entry.avgW, 'W')],
    ['Indoor / out', USE_TEXT[entry.use] ?? null],
    ['Voltage', entry.voltage === '' ? null : `${entry.voltage.replace(/(\d)-(\d)/g, '$1 to $2')} V`],
    ['Connector', entry.connector || null],
    ['Per circuit', chain],
  ];

  return (
    <>
      <p className="text-body font-semibold break-words text-fg">{entry.model}</p>
      <p className="text-caption text-fg-muted">{entry.own ? 'Your preset' : entry.brand}</p>
      <dl className="mt-3 grid grid-cols-[auto_minmax(0,1fr)] gap-x-3 gap-y-1 text-caption">
        {facts.map(([label, value]) => (
          <div key={label} className="contents">
            <dt className="text-fg-subtle">{label}</dt>
            <dd className={`break-words tabular ${value === null ? 'text-fg-subtle' : 'font-medium text-fg'}`}>
              {value ?? 'not stated'}
            </dd>
          </div>
        ))}
      </dl>
      <div className="mt-3 flex flex-col gap-1 border-t border-line pt-2 text-caption break-words text-fg-muted">
        {entry.status === null ? (
          <p>Saved by you. Check it against the data sheet of your panel.</p>
        ) : (
          <p>
            {entry.source}.{' '}
            {entry.status === 'maker' ? "Manufacturer's document." : "Manufacturer's document on another site."}
          </p>
        )}
        {entry.note && <p className="text-fg">{entry.note}</p>}
      </div>
    </>
  );
}
