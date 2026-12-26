import { describe, expect, it } from 'vitest';
import type { OutputSlice, SliceRotation } from '../../types/outputMap';
import { getRegionText } from './checks';
import { findSlice } from './edit';
import { getPlacedSlice } from './geometry';
import { getEdgeRange, getLineStep, getScreenEdge, moveEdge, setSliceRegion } from './region';
import { IMAG_L, SCREENS, overviewMap } from './testFixtures';

const base = findSlice(overviewMap(), 'l')!.slice;
const at = (slice: OutputSlice) => getPlacedSlice(slice, IMAG_L)!.rect;
const set = (slice: OutputSlice, span: NonNullable<ReturnType<typeof moveEdge>>) => {
  const map = overviewMap();
  map.outputs[2]!.slices[0] = slice;
  return findSlice(setSliceRegion(map, slice.id, span, SCREENS), slice.id)!.slice;
};

describe('the region of a slice', () => {
  it('names the screen edge at each side of a turned slice', () => {
    expect(getScreenEdge('right', 0)).toBe('right');
    // Turned clockwise, the top of the screen is at the right
    expect(getScreenEdge('right', 90)).toBe('top');
    expect(getScreenEdge('right', 180)).toBe('left');
    expect(getScreenEdge('top', 270)).toBe('right');
  });

  it('moves the split line the way of the arrow, also on a turned slice', () => {
    expect(getLineStep('ArrowRight', 'column', 0)).toBe(1);
    expect(getLineStep('ArrowDown', 'row', 0)).toBe(1);
    // Turned clockwise the columns count downwards and the rows to the left
    expect(getLineStep('ArrowDown', 'column', 90)).toBe(1);
    expect(getLineStep('ArrowRight', 'row', 90)).toBe(-1);
    expect(getLineStep('ArrowRight', 'column', 180)).toBe(-1);
    expect(getLineStep('ArrowUp', 'column', 0)).toBe(0);
    expect(getLineStep('a', 'column', 0)).toBe(0);
  });

  it('moves one edge in whole panels and stops at the screen and at one panel', () => {
    expect(moveEdge(base, IMAG_L, 'right', -1)).toEqual({ col: 1, row: 1, cols: 3, rows: 5 });
    expect(moveEdge(base, IMAG_L, 'right', -9)).toEqual({ col: 1, row: 1, cols: 1, rows: 5 });
    expect(moveEdge(base, IMAG_L, 'right', 1)).toBeNull();
    expect(moveEdge(base, IMAG_L, 'top', -2)).toEqual({ col: 1, row: 3, cols: 4, rows: 3 });
    expect(getEdgeRange(base, IMAG_L, 'left')).toEqual({ value: 1, min: 1, max: 4 });
  });

  it.each<SliceRotation>([0, 90, 180, 270])('keeps the panels that stay where they are, turned %i', (rotation) => {
    const slice = { ...base, x: 100, y: 50, rotation };
    const span = moveEdge(slice, IMAG_L, 'left', -1)!;
    const next = set(slice, span);
    // The right part of the slice that was cut off by the split is the same rectangle before and after
    const rest = set(slice, moveEdge(slice, IMAG_L, 'left', -2)!);
    const nextRest = set(next, moveEdge(next, IMAG_L, 'left', -1)!);
    expect(at(nextRest)).toEqual(at(rest));
    const { width, height } = at(next);
    const turned = rotation === 90 || rotation === 270;
    expect([width, height]).toEqual(turned ? [1000, 600] : [600, 1000]);
  });

  it('leaves the map alone for the same or an impossible region', () => {
    const map = overviewMap();
    expect(setSliceRegion(map, 'l', { col: 1, row: 1, cols: 4, rows: 5 }, SCREENS)).toBe(map);
    expect(setSliceRegion(map, 'l', { col: 9, row: 1, cols: 1, rows: 1 }, SCREENS)).toBe(map);
    expect(setSliceRegion(map, 'l', { col: 1, row: 1, cols: 0, rows: 1 }, SCREENS)).toBe(map);
  });

  it('says what leaves every slice, what lies twice and what comes back', () => {
    const map = overviewMap();
    const less = { col: 1, row: 1, cols: 3, rows: 5 };
    expect(getRegionText(map, IMAG_L, 'l', less)).toBe('column 4 goes to no slice');
    const smaller = setSliceRegion(map, 'l', less, SCREENS);
    expect(getRegionText(smaller, IMAG_L, 'l', { ...less, cols: 4 })).toBe('column 4 comes back to the slice');
    const [a] = map.outputs[0]!.slices;
    expect(getRegionText(map, { ...IMAG_L, id: 'MAIN', cols: 40, rows: 10 }, a!.id, { ...a!, cols: 21 })).toBe(
      'column 21 will be in two slices',
    );
    expect(getRegionText(map, IMAG_L, 'l', { col: 1, row: 1, cols: 4, rows: 5 })).toBeNull();
  });
});
