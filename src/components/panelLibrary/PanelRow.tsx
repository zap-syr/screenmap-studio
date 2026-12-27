import { memo } from 'react';
import type { PanelEntry } from '../../lib/cabling/panelLibrary/catalog';
import { GRID_CLASS, type Columns } from './columns';

interface PanelRowProps {
  entry: PanelEntry;
  id: string;
  columns: Columns;
  selected: boolean;
  /** Cannot be used, by the rule of the window it is listed in. */
  off: boolean;
  onSelect: (presetId: string) => void;
  onUse: (presetId: string) => void;
}

/** Memoized: the highlight moves through hundreds of rows. */
function PanelRow({ entry, id, columns, selected, off, onSelect, onUse }: PanelRowProps) {
  return (
    <div
      id={id}
      role="option"
      aria-selected={selected}
      aria-disabled={off || undefined}
      onClick={() => onSelect(entry.preset.id)}
      onDoubleClick={() => onUse(entry.preset.id)}
      className={`${GRID_CLASS[columns]} h-control-sm shrink-0 cursor-pointer rounded-control-sm text-caption tabular ${
        selected ? 'bg-selected' : 'hover:bg-hover'
      } ${off ? 'text-fg-disabled' : 'text-fg-muted'}`}
    >
      {columns !== 'brand' && <span className="truncate">{entry.brand}</span>}
      <span className={`truncate text-body font-medium ${off ? '' : 'text-fg'}`}>
        {entry.model}
        {entry.hint && <span className="font-normal text-fg-subtle"> ({entry.hint})</span>}
      </span>
      <span className="text-right">{entry.pitchMm ?? ''}</span>
      <span className="truncate">{entry.widthMm && entry.heightMm ? `${entry.widthMm} x ${entry.heightMm}` : ''}</span>
      {columns === 'all' && <span className="text-right">{entry.weightKg ?? ''}</span>}
      <span className={`text-right font-semibold ${off ? '' : 'text-fg'}`}>{entry.maxW ?? '-'}</span>
      {columns === 'all' && <span className="text-right">{entry.avgW ?? ''}</span>}
      <span>{entry.use === 'in' ? 'In' : entry.use === 'out' ? 'Out' : entry.use ? 'Both' : ''}</span>
    </div>
  );
}

export default memo(PanelRow);
