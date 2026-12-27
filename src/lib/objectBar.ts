/**
 * Where the bar of the selected object stands on a stage: above the object (over its caption or header), slid
 * sideways past neighbors while still over the object, else below it, else docked over the zoom toolbar. All values
 * are px of the stage container.
 */
import type { Rect } from '../types/canvas';

export const OBJECT_BAR_HEIGHT = 28;
/** Between the bar and what it stands above or below. */
export const OBJECT_BAR_GAP = 6;
/** Kept free at the edges of the stage. */
const EDGE = 4;
/** Kept free between the bar and a neighbor beside it. */
const CLEAR = 4;
/** How much of the object the bar must still stand over after sliding (all of a narrower object). */
const MIN_OVER = 24;
/** From the bottom of the stage to the dock: above the zoom toolbar (12 px off the edge, 36 px high). */
const DOCK_BOTTOM = 56;

export type BarSide = 'above' | 'below' | 'dock';

export interface BarPlacement {
  x: number;
  y: number;
  side: BarSide;
}

export interface BarPlaceInput {
  /** The selected object, or the box around several. */
  target: Rect;
  view: { width: number; height: number };
  /** Width of the bar. */
  width: number;
  /** What belongs to the object and stands above or below it (caption, output header): the bar goes past it. */
  own?: readonly Rect[];
  /** Pictures, captions, headers and stage buttons it must not lie on. */
  avoid?: readonly Rect[];
}

const meets = (r: Rect, top: number, bottom: number) => r.y < bottom && r.y + r.height > top;

/** The value of [min, max] nearest to `ideal` that lies in none of the open ranges `blocked`, or null. */
export function nearestFree(
  ideal: number,
  min: number,
  max: number,
  blocked: readonly (readonly [number, number])[],
): number | null {
  if (min > max) return null;
  const start = Math.min(max, Math.max(min, ideal));
  let best: number | null = null;
  for (const v of [start, ...blocked.flat()]) {
    if (v < min || v > max || blocked.some(([from, to]) => v > from && v < to)) continue;
    if (best === null || Math.abs(v - start) < Math.abs(best - start)) best = v;
  }
  return best;
}

/** The x nearest to the middle of the object where the band [y, y + height] is free, or null. */
function freeX(input: BarPlaceInput, y: number): number | null {
  const { target, view, width } = input;
  const over = Math.min(MIN_OVER, target.width, width);
  const min = Math.max(EDGE, target.x + over - width);
  const max = Math.min(view.width - EDGE - width, target.x + target.width - over);
  // Open ranges of x in which the bar would lie on something
  const blocked = [...(input.own ?? []), ...(input.avoid ?? [])]
    .filter((r) => meets(r, y, y + OBJECT_BAR_HEIGHT))
    .map((r) => [r.x - CLEAR - width, r.x + r.width + CLEAR] as const);
  return nearestFree(target.x + target.width / 2 - width / 2, min, max, blocked);
}

/** The y above the object, lifted over its own caption or header. */
function yAbove({ target, own = [] }: BarPlaceInput): number {
  let y = target.y - OBJECT_BAR_GAP - OBJECT_BAR_HEIGHT;
  // Nearest first: lifting over a caption can bring the bar onto the header above it
  for (const r of [...own].sort((a, b) => b.y - a.y)) {
    if (r.y < target.y && meets(r, y, y + OBJECT_BAR_HEIGHT)) y = r.y - OBJECT_BAR_GAP - OBJECT_BAR_HEIGHT;
  }
  return y;
}

function yBelow({ target, own = [] }: BarPlaceInput): number {
  const bottom = target.y + target.height;
  let y = bottom + OBJECT_BAR_GAP;
  for (const r of [...own].sort((a, b) => a.y - b.y)) {
    if (r.y + r.height > bottom && meets(r, y, y + OBJECT_BAR_HEIGHT)) y = r.y + r.height + OBJECT_BAR_GAP;
  }
  return y;
}

/** Where the bar was when a field of it got the focus, and the view it stood in. */
export interface HeldPlacement {
  place: BarPlacement;
  view: string;
}

/**
 * A bar with a focused field does not move under the typing, also when the object does. A zoom, a pan or another
 * size of the stage moves it with its object, and a bar that has grown meanwhile stays inside the stage.
 */
export function placeHeldBar(
  held: HeldPlacement,
  viewKey: string,
  input: BarPlaceInput,
): { place: BarPlacement | null; held: HeldPlacement | null } {
  if (held.view === viewKey) {
    const x = Math.max(EDGE, Math.min(held.place.x, input.view.width - EDGE - input.width));
    return { place: { ...held.place, x }, held };
  }
  const place = placeObjectBar(input);
  return { place, held: place && { place, view: viewKey } };
}

/** null when the object is out of sight: the bar is hidden with it. */
export function placeObjectBar(input: BarPlaceInput): BarPlacement | null {
  const { target, view, width } = input;
  const visible =
    target.x < view.width && target.x + target.width > 0 && target.y < view.height && target.y + target.height > 0;
  if (!visible) return null;

  for (const side of ['above', 'below'] as const) {
    const y = side === 'above' ? yAbove(input) : yBelow(input);
    if (y < EDGE || y + OBJECT_BAR_HEIGHT > view.height - EDGE) continue;
    const x = freeX(input, y);
    if (x !== null) return { x: Math.round(x), y: Math.round(y), side };
  }
  return {
    x: Math.round(Math.max(EDGE, (view.width - width) / 2)),
    y: Math.round(Math.max(EDGE, view.height - DOCK_BOTTOM - OBJECT_BAR_HEIGHT)),
    side: 'dock',
  };
}
