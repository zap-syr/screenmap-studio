/** What the bar of the selected slices holds: position and actions, or the split of one slice. */
import { useState, type KeyboardEvent } from 'react';
import { Columns2, Minus, Plus, RotateCw, Rows2, X } from 'lucide-react';
import { MAX_POSITION_PX } from '../../lib/canvasCalc';
import { getSplitRange, type Split, type SplitAxis } from '../../lib/outputMap/edit';
import { MAX_MAP_SLICES, SLICE_LIMIT_MESSAGE, countSlices } from '../../lib/outputMap/formats';
import { getSpanRect, type PlacedSlice } from '../../lib/outputMap/geometry';
import { useOutputs } from '../../store/useOutputs';
import { useOutputsUi } from '../../store/useOutputsUi';
import type { MediaOutput } from '../../types/outputMap';
import Button from '../ui/Button';
import { ObjectBarButton, ObjectBarField, ObjectBarGroup, type FieldStatus } from '../ui/ObjectBar';

const AXES: ReadonlyArray<{ axis: SplitAxis; label: string; Icon: typeof Columns2 }> = [
  { axis: 'column', label: 'Split by column', Icon: Columns2 },
  { axis: 'row', label: 'Split by row', Icon: Rows2 },
];

interface SliceBarProps {
  selected: ReadonlyArray<PlacedSlice & { output: MediaOutput }>;
  onStatus: (status: FieldStatus | null) => void;
}

export function SliceBar({ selected, onStatus }: SliceBarProps) {
  const { activeMap, rotate, removeSlices, setPosition, moveSlices } = useOutputs();
  const { openSplit } = useOutputsUi();
  // One position can be shown and typed only for one slice
  const single = selected.length === 1 ? selected[0] : undefined;
  const ids = selected.map((s) => s.slice.id);
  // A split adds a slice
  const full = activeMap !== null && countSlices(activeMap) >= MAX_MAP_SLICES;
  const title = `Position in ${single ? single.output.name : 'the output'}`;

  return (
    <>
      {/* Keyed by the slice: a half-typed value never lands on another one */}
      <ObjectBarGroup key={single?.slice.id ?? ''}>
        {(['X', 'Y'] as const).map((axis) => {
          const key = axis === 'X' ? 'x' : 'y';
          const value = single?.rect[key] ?? 0;
          return (
            <ObjectBarField
              key={axis}
              axis={axis}
              title={title}
              min={-MAX_POSITION_PX}
              value={value}
              position={value}
              disabled={!single}
              blank={!single}
              onCommit={(next) => single && setPosition(single.slice.id, { [key]: next })}
              onNudge={(d) => single && moveSlices([single.slice.id], axis === 'X' ? d : 0, axis === 'Y' ? d : 0)}
              onStatus={onStatus}
            />
          );
        })}
      </ObjectBarGroup>
      <ObjectBarGroup>
        {AXES.map(({ axis, label, Icon }) => {
          const splittable = single !== undefined && getSplitRange(single.span, axis) !== null;
          return (
            <ObjectBarButton
              key={axis}
              label={splittable && full ? SLICE_LIMIT_MESSAGE : label}
              icon={<Icon size={14} aria-hidden />}
              disabled={!splittable || full}
              onClick={() => single && openSplit({ sliceId: single.slice.id, axis })}
            />
          );
        })}
        <ObjectBarButton
          label="Rotate by 90 degrees"
          shortcut="R"
          icon={<RotateCw size={14} aria-hidden />}
          onClick={() => rotate(ids)}
        />
      </ObjectBarGroup>
      <ObjectBarGroup>
        <ObjectBarButton
          label="Remove from output"
          shortcut="Del"
          icon={<X size={14} aria-hidden />}
          onClick={() => removeSlices(ids)}
          danger
        />
      </ObjectBarGroup>
    </>
  );
}

/** "960 x 1728 px each", or both sizes when they differ. */
function describeParts({ span, pattern }: PlacedSlice, split: Split): string {
  const column = split.axis === 'column';
  const first = split.after - (column ? span.col : span.row) + 1;
  const sizes = [first, (column ? span.cols : span.rows) - first].map((lines) => {
    const { width, height } = getSpanRect(column ? { ...span, cols: lines } : { ...span, rows: lines }, pattern);
    return `${width} x ${height}`;
  });
  return sizes[0] === sizes[1] ? `${sizes[0]} px each` : `${sizes[0]} + ${sizes[1]} px`;
}

interface SplitBarProps {
  placed: PlacedSlice;
  split: Split;
  /** Another direction, which takes its own default line. */
  onAxis: (axis: SplitAxis) => void;
  onAfter: (after: number) => void;
  onApply: () => void;
  onClose: () => void;
  /** Enter, Escape and the arrows, the same as with the focus on the stage. */
  onKey: (e: KeyboardEvent<HTMLElement>) => void;
}

/** Where to cut a slice: between columns or between rows, on the panel edges. */
export function SplitBar({ placed, split, onAxis, onAfter, onApply, onClose, onKey }: SplitBarProps) {
  // What is being typed, for as long as the line stands where it stood then
  const [typed, setTyped] = useState<{ text: string; after: number } | null>(null);
  const range = getSplitRange(placed.span, split.axis);
  if (!range) return null;
  const set = (after: number) => onAfter(Math.min(range.max, Math.max(range.min, after)));
  const name = `After ${split.axis}`;
  const isLine = (text: string) =>
    text !== '' && Number.isInteger(Number(text)) && Number(text) >= range.min && Number(text) <= range.max;
  // A typed text that names no line: the cut stays where it was, and Enter does not make it
  const invalid = typed?.after === split.after && !isLine(typed.text);

  return (
    <div className="flex items-center" onKeyDown={onKey}>
      <ObjectBarGroup>
        {AXES.map(({ axis, label, Icon }) => (
          <ObjectBarButton
            key={axis}
            label={label}
            icon={<Icon size={14} aria-hidden />}
            pressed={split.axis === axis}
            disabled={!getSplitRange(placed.span, axis)}
            onClick={() => split.axis !== axis && onAxis(axis)}
          />
        ))}
      </ObjectBarGroup>
      <ObjectBarGroup>
        <span className="px-1 text-caption text-fg-muted">{name}</span>
        <span
          className={`flex h-5.5 items-center rounded-control-sm border bg-field ${
            invalid ? 'border-danger' : 'border-field-line focus-within:border-accent'
          }`}
        >
          <ObjectBarButton
            label={`${name}: one less`}
            icon={<Minus size={12} aria-hidden />}
            className="size-5!"
            disabled={split.after <= range.min}
            onClick={() => set(split.after - 1)}
          />
          <input
            // The split opens with the line ready to be moved
            autoFocus
            type="text"
            inputMode="numeric"
            role="spinbutton"
            aria-label={name}
            aria-valuenow={split.after}
            aria-valuemin={range.min}
            aria-valuemax={range.max}
            value={typed?.after === split.after ? typed.text : split.after}
            onFocus={(e) => e.currentTarget.select()}
            onBlur={() => setTyped(null)}
            aria-invalid={invalid}
            onChange={(e) => {
              const text = e.currentTarget.value;
              const usable = isLine(text);
              setTyped({ text, after: usable ? Number(text) : split.after });
              if (usable) onAfter(Number(text));
            }}
            onKeyDown={(e) => {
              if (e.key !== 'Enter' || !invalid) return;
              e.preventDefault();
              e.stopPropagation();
            }}
            className="w-7 bg-transparent text-center text-caption text-fg tabular outline-none"
          />
          <ObjectBarButton
            label={`${name}: one more`}
            icon={<Plus size={12} aria-hidden />}
            className="size-5!"
            disabled={split.after >= range.max}
            onClick={() => set(split.after + 1)}
          />
        </span>
        <span role="status" className={`px-1.5 text-caption tabular ${invalid ? 'text-danger' : 'text-fg-muted'}`}>
          {invalid ? `${range.min} to ${range.max}` : describeParts(placed, split)}
        </span>
        <Button size="sm" variant="ghost" className="h-5.5!" onClick={onClose}>
          Cancel
        </Button>
        <Button size="sm" variant="primary" className="h-5.5!" onClick={onApply}>
          Split
        </Button>
      </ObjectBarGroup>
    </div>
  );
}
