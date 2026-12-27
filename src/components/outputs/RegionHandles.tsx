/** Handles on the border of the selected slice: each moves one edge of its region by whole panels. */
import { useState, type KeyboardEvent, type MouseEvent } from 'react';
import type { PlacedSlice, Side } from '../../lib/outputMap/geometry';
import { getEdgeRange, getScreenEdge, isColumnEdge } from '../../lib/outputMap/region';
import type { Rect } from '../../types/canvas';

/** A slice smaller than this on the stage has no handles: zoom in to drag its region. */
export const HANDLE_MIN_SIDE = 64;

const SIDES: readonly Side[] = ['top', 'right', 'bottom', 'left'];
/** The arrow that moves an edge outwards. */
const OUTWARD: Record<Side, string> = { top: 'ArrowUp', right: 'ArrowRight', bottom: 'ArrowDown', left: 'ArrowLeft' };

interface RegionHandlesProps {
  placed: PlacedSlice;
  /** The slice on the stage. */
  rect: Rect;
  /** `side` is that of the slice in the output, `edge` that of its screen. */
  onDragStart: (side: Side, edge: Side, e: MouseEvent) => void;
  onStep: (edge: Side, steps: number, repeat: boolean) => void;
}

export default function RegionHandles({ placed, rect, onDragStart, onStep }: RegionHandlesProps) {
  const [focused, setFocused] = useState(false);
  // Arrows can shrink the slice below the limit: a handle with the focus stays, or the next arrow moves the slice
  if (!focused && Math.min(rect.width, rect.height) < HANDLE_MIN_SIDE) return null;
  const { slice, pattern } = placed;

  return (
    // In the order Tab goes through them
    <>
      {SIDES.map((side) => {
        const edge = getScreenEdge(side, slice.rotation);
        const range = getEdgeRange(slice, pattern, edge);
        // A screen of one column or row has nothing to take or leave here
        if (!range || (range.min === range.value && range.max === range.value)) return null;
        const upright = side === 'left' || side === 'right';
        const noun = isColumnEdge(edge) ? 'column' : 'row';
        const x = side === 'left' ? rect.x : side === 'right' ? rect.x + rect.width : rect.x + rect.width / 2;
        const y = side === 'top' ? rect.y : side === 'bottom' ? rect.y + rect.height : rect.y + rect.height / 2;
        const onKeyDown = (e: KeyboardEvent) => {
          if (!e.key.startsWith('Arrow') || e.ctrlKey || e.metaKey || e.altKey) return;
          // The arrows belong to the handle: none of them nudges the slice
          e.preventDefault();
          const out = OUTWARD[side];
          const back = OUTWARD[SIDES[(SIDES.indexOf(side) + 2) % 4]!];
          if (e.key === out) onStep(edge, 1, e.repeat);
          else if (e.key === back) onStep(edge, -1, e.repeat);
        };
        return (
          <button
            key={side}
            type="button"
            role="slider"
            aria-label={`Region: ${edge} edge of the screen`}
            aria-orientation={upright ? 'horizontal' : 'vertical'}
            aria-valuenow={range.value}
            aria-valuemin={range.min}
            aria-valuemax={range.max}
            aria-valuetext={`${noun} ${range.value}`}
            data-region-handle
            className={`group absolute z-[1] flex -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-chip ${
              upright ? 'h-7 w-3.5 cursor-ew-resize' : 'h-3.5 w-7 cursor-ns-resize'
            }`}
            style={{ left: x, top: y }}
            onMouseDown={(e) => {
              if (e.button !== 0) return;
              e.preventDefault();
              e.stopPropagation();
              onDragStart(side, edge, e);
            }}
            onKeyDown={onKeyDown}
            onFocus={() => setFocused(true)}
            onBlur={(e) => {
              // From handle to handle the focus stays with them
              if (!(e.relatedTarget instanceof Element && e.relatedTarget.matches('[data-region-handle]'))) {
                setFocused(false);
              }
            }}
          >
            <span
              aria-hidden
              className={`rounded-full border border-app bg-fg group-hover:bg-accent ${upright ? 'h-5 w-1.5' : 'h-1.5 w-5'}`}
            />
          </button>
        );
      })}
    </>
  );
}
