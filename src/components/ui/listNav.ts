/**
 * Pure helpers for keyboard navigation in option lists (Select, Menu, SegmentedControl).
 * A list is described by its `disabled` flags; all functions return -1 when nothing can be reached.
 */

export function firstEnabledIndex(disabled: readonly boolean[]): number {
  return disabled.findIndex((d) => !d);
}

export function lastEnabledIndex(disabled: readonly boolean[]): number {
  return disabled.findLastIndex((d) => !d);
}

/**
 * Next enabled index in the given direction, skipping disabled entries. With `wrap` the search continues
 * from the other end; without it, the current index is kept at the edge. `from` may be -1 (nothing active).
 */
export function nextEnabledIndex(disabled: readonly boolean[], from: number, direction: 1 | -1, wrap: boolean): number {
  const n = disabled.length;
  if (n === 0) return -1;
  for (let step = 1; step <= n; step++) {
    let i = from + direction * step;
    if (wrap) i = ((i % n) + n) % n;
    else if (i < 0 || i >= n) break;
    if (!disabled[i]) return i;
  }
  return disabled[from] === false ? from : -1;
}

/** Moves by up to `count` enabled entries without wrapping (PageUp / PageDown). */
export function moveEnabledBy(disabled: readonly boolean[], from: number, direction: 1 | -1, count: number): number {
  let current = from;
  for (let i = 0; i < count; i++) {
    const next = nextEnabledIndex(disabled, current, direction, false);
    if (next === current || next === -1) break;
    current = next;
  }
  return current;
}

/**
 * Arrows over equal grids standing one under the other (the ports of each unit), cells counted through all of
 * them. Up and Down stay in the column, also from one grid to the next, and stop at the last cell of a shorter
 * line; Left and Right go on along the cells. Null for another key.
 */
export function stepInGrids(
  key: string,
  at: number,
  { grids, count, columns }: { grids: number; count: number; columns: number },
): number | null {
  const total = grids * count;
  if (key === 'ArrowLeft' || key === 'ArrowRight') {
    return Math.min(total - 1, Math.max(0, at + (key === 'ArrowLeft' ? -1 : 1)));
  }
  if (key !== 'ArrowUp' && key !== 'ArrowDown') return null;
  const grid = Math.floor(at / count);
  const own = at - grid * count;
  const column = own % columns;
  const line = Math.floor(own / columns);
  const lines = Math.ceil(count / columns);
  // The line in one long column of lines
  const to = grid * lines + line + (key === 'ArrowUp' ? -1 : 1);
  if (to < 0 || to >= grids * lines) return at;
  return Math.floor(to / lines) * count + Math.min(count - 1, (to % lines) * columns + column);
}

/** Typeahead buffer lifetime (ms). */
export const TYPEAHEAD_TIMEOUT_MS = 500;

/** True for a printable single character that should feed the typeahead (not a shortcut). */
export function isTypeaheadKey(e: { key: string; ctrlKey: boolean; metaKey: boolean; altKey: boolean }): boolean {
  return e.key.length === 1 && e.key !== ' ' && !e.ctrlKey && !e.metaKey && !e.altKey;
}

/** Appends a typed character to the buffer; the buffer restarts when the last key was too long ago. */
export function appendTypeahead(buffer: string, lastKeyAt: number, now: number, key: string): string {
  const fresh = now - lastKeyAt > TYPEAHEAD_TIMEOUT_MS;
  return (fresh ? '' : buffer) + key.toLowerCase();
}

/**
 * Finds the entry whose text starts with the buffer (case-insensitive). A single character, or the same
 * character repeated, cycles through the entries that start with it, beginning after `current`. A longer
 * buffer searches from the current entry (inclusive) so refining a match does not jump away.
 */
export function findTypeaheadMatch(
  texts: readonly string[],
  disabled: readonly boolean[],
  buffer: string,
  current: number,
): number {
  const n = texts.length;
  if (n === 0 || buffer === '') return -1;
  const first = buffer[0] ?? '';
  const repeated = buffer.length > 1 && [...buffer].every((c) => c === first);
  const needle = repeated ? first : buffer;
  const start = needle.length === 1 ? current + 1 : Math.max(current, 0);
  for (let step = 0; step < n; step++) {
    const i = (((start + step) % n) + n) % n;
    if (!disabled[i] && (texts[i] ?? '').toLowerCase().startsWith(needle)) return i;
  }
  return -1;
}
