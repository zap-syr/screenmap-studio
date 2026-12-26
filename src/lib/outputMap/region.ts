// Which panels of its screen a slice shows, changed edge by edge (pure).
import type { OutputMap, OutputSlice, PanelSpan, SliceRotation } from '../../types/outputMap';
import type { PatternConfig } from '../../types/pattern';
import { clampPosition, findSlice } from './edit';
import { getSliceSpan, getSpanRect, rotateSubRect, type Side } from './geometry';

const CLOCKWISE: readonly Side[] = ['top', 'right', 'bottom', 'left'];

/** The edge of the screen that stands at this side of a turned slice in its output. */
export function getScreenEdge(outputSide: Side, rotation: SliceRotation): Side {
  return CLOCKWISE[(CLOCKWISE.indexOf(outputSide) - rotation / 90 + 4) % 4]!;
}

export const isColumnEdge = (edge: Side) => edge === 'left' || edge === 'right';

/**
 * What an arrow key adds to the last column or row of the first part of a split: the line goes the way of the
 * arrow on screen, also on a turned slice. 0 for an arrow along the line.
 */
export function getLineStep(key: string, axis: 'column' | 'row', rotation: SliceRotation): number {
  const arrow = ['ArrowUp', 'ArrowRight', 'ArrowDown', 'ArrowLeft'].indexOf(key);
  if (arrow < 0) return 0;
  // Where the columns or rows count to in the output, as an index of the arrows above
  const forward = ((axis === 'column' ? 1 : 2) + rotation / 90) % 4;
  return arrow === forward ? 1 : arrow === (forward + 2) % 4 ? -1 : 0;
}

/** The column or row of the screen at an edge of the visible region, and how far that edge can go. */
export function getEdgeRange(slice: OutputSlice, pattern: PatternConfig, edge: Side) {
  const span = getSliceSpan(slice, pattern);
  if (!span) return null;
  const column = isColumnEdge(edge);
  const first = column ? span.col : span.row;
  const last = first + (column ? span.cols : span.rows) - 1;
  return edge === 'left' || edge === 'top'
    ? { value: first, min: 1, max: last }
    : { value: last, min: first, max: column ? pattern.cols : pattern.rows };
}

/**
 * The stored region after an edge moved by `steps` whole panels, outwards when positive; null when nothing
 * changes. The other edges stay as stored, also those a shrunk grid hides.
 */
export function moveEdge(slice: OutputSlice, pattern: PatternConfig, edge: Side, steps: number): PanelSpan | null {
  const range = getEdgeRange(slice, pattern, edge);
  if (!range) return null;
  const near = edge === 'left' || edge === 'top';
  const value = Math.min(range.max, Math.max(range.min, range.value + (near ? -steps : steps)));
  if (value === range.value) return null;
  const column = isColumnEdge(edge);
  const first = column ? slice.col : slice.row;
  const last = first + (column ? slice.cols : slice.rows) - 1;
  const from = near ? value : first;
  const count = (near ? last : value) - from + 1;
  const span = { col: slice.col, row: slice.row, cols: slice.cols, rows: slice.rows };
  return column ? { ...span, col: from, cols: count } : { ...span, row: from, rows: count };
}

/** The slice with another region: the panels that stay do not move in the output. */
export function withRegion(slice: OutputSlice, pattern: PatternConfig, span: PanelSpan): OutputSlice {
  const before = getSpanRect(slice, pattern);
  const after = getSpanRect(span, pattern);
  const at = rotateSubRect({ ...after, x: after.x - before.x, y: after.y - before.y }, before, slice.rotation);
  return { ...slice, ...span, x: clampPosition(slice.x + at.x), y: clampPosition(slice.y + at.y) };
}

export function setSliceRegion(
  map: OutputMap,
  sliceId: string,
  span: PanelSpan,
  patterns: readonly PatternConfig[],
): OutputMap {
  const found = findSlice(map, sliceId);
  const pattern = found && patterns.find((p) => p.id === found.slice.patternId);
  if (!found || !pattern) return map;
  const { slice, output } = found;
  const whole = [span.col, span.row, span.cols, span.rows].every((n) => Number.isInteger(n) && n >= 1);
  const same = span.col === slice.col && span.row === slice.row && span.cols === slice.cols && span.rows === slice.rows;
  if (!whole || same) return map;
  const next = withRegion(slice, pattern, span);
  // A region with no panel of the screen would be a slice that is nowhere
  if (!getSliceSpan(next, pattern)) return map;
  return {
    ...map,
    outputs: map.outputs.map((o) =>
      o === output ? { ...o, slices: o.slices.map((s) => (s === slice ? next : s)) } : o,
    ),
  };
}
