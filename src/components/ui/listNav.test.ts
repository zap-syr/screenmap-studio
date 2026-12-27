import { describe, expect, it } from 'vitest';
import {
  appendTypeahead,
  findTypeaheadMatch,
  firstEnabledIndex,
  isTypeaheadKey,
  lastEnabledIndex,
  moveEnabledBy,
  nextEnabledIndex,
  stepInGrids,
} from './listNav';

const key = (k: string, mods: Partial<{ ctrlKey: boolean; metaKey: boolean; altKey: boolean }> = {}) => ({
  key: k,
  ctrlKey: false,
  metaKey: false,
  altKey: false,
  ...mods,
});

describe('arrows over the grids of several units', () => {
  const two = { grids: 2, count: 10, columns: 10 };
  const lines = { grids: 2, count: 6, columns: 4 };

  it('goes up and down in the same column from unit to unit and stops at the ends', () => {
    expect(stepInGrids('ArrowDown', 3, two)).toBe(13);
    expect(stepInGrids('ArrowUp', 13, two)).toBe(3);
    expect(stepInGrids('ArrowUp', 3, two)).toBe(3);
    expect(stepInGrids('ArrowDown', 13, two)).toBe(13);
  });

  it('stops at the last port of a shorter line', () => {
    // Two lines of 4 and 2 cells in each grid
    expect(stepInGrids('ArrowDown', 3, lines)).toBe(5);
    expect(stepInGrids('ArrowDown', 5, lines)).toBe(7);
    expect(stepInGrids('ArrowUp', 9, lines)).toBe(5);
  });

  it('goes along the cells with Left and Right, and leaves other keys alone', () => {
    expect(stepInGrids('ArrowRight', 9, two)).toBe(10);
    expect(stepInGrids('ArrowLeft', 0, two)).toBe(0);
    expect(stepInGrids('Enter', 0, two)).toBeNull();
  });
});

describe('enabled index navigation', () => {
  const d = [false, true, false, false, true];

  it('finds the first and last enabled entries', () => {
    expect(firstEnabledIndex(d)).toBe(0);
    expect(lastEnabledIndex(d)).toBe(3);
    expect(firstEnabledIndex([true, true])).toBe(-1);
    expect(lastEnabledIndex([])).toBe(-1);
  });

  it('skips disabled entries', () => {
    expect(nextEnabledIndex(d, 0, 1, true)).toBe(2);
    expect(nextEnabledIndex(d, 2, -1, true)).toBe(0);
  });

  it('wraps around when asked to', () => {
    expect(nextEnabledIndex(d, 3, 1, true)).toBe(0);
    expect(nextEnabledIndex(d, 0, -1, true)).toBe(3);
  });

  it('stays at the edge without wrapping', () => {
    expect(nextEnabledIndex(d, 3, 1, false)).toBe(3);
    expect(nextEnabledIndex(d, 0, -1, false)).toBe(0);
  });

  it('starts from nothing active', () => {
    expect(nextEnabledIndex(d, -1, 1, false)).toBe(0);
    expect(nextEnabledIndex(d, -1, -1, true)).toBe(3);
  });

  it('returns -1 when everything is disabled or the list is empty', () => {
    expect(nextEnabledIndex([true, true], 0, 1, true)).toBe(-1);
    expect(nextEnabledIndex([], -1, 1, true)).toBe(-1);
  });

  it('moves by a page and clamps at the end', () => {
    const open = Array.from({ length: 25 }, () => false);
    expect(moveEnabledBy(open, 2, 1, 10)).toBe(12);
    expect(moveEnabledBy(open, 20, 1, 10)).toBe(24);
    expect(moveEnabledBy(open, 3, -1, 10)).toBe(0);
  });
});

describe('typeahead', () => {
  const texts = ['P2.5', 'P2.6', 'P2.84', 'P3.9', 'Banana'];
  const none = texts.map(() => false);

  it('recognizes printable keys only', () => {
    expect(isTypeaheadKey(key('a'))).toBe(true);
    expect(isTypeaheadKey(key('7'))).toBe(true);
    expect(isTypeaheadKey(key(' '))).toBe(false);
    expect(isTypeaheadKey(key('Enter'))).toBe(false);
    expect(isTypeaheadKey(key('a', { ctrlKey: true }))).toBe(false);
  });

  it('accumulates within the timeout and restarts after it', () => {
    expect(appendTypeahead('', 0, 1000, 'P')).toBe('p');
    expect(appendTypeahead('p', 1000, 1300, '2')).toBe('p2');
    expect(appendTypeahead('p2', 1300, 2000, 'B')).toBe('b');
  });

  it('matches by prefix and refines from the current entry', () => {
    expect(findTypeaheadMatch(texts, none, 'p2', -1)).toBe(0);
    expect(findTypeaheadMatch(texts, none, 'p2.8', 1)).toBe(2);
    expect(findTypeaheadMatch(texts, none, 'p2.6', 1)).toBe(1);
  });

  it('cycles on a repeated single character', () => {
    expect(findTypeaheadMatch(texts, none, 'p', 0)).toBe(1);
    expect(findTypeaheadMatch(texts, none, 'pp', 1)).toBe(2);
    expect(findTypeaheadMatch(texts, none, 'p', 3)).toBe(0);
  });

  it('ignores disabled entries and reports no match', () => {
    expect(findTypeaheadMatch(texts, [true, false, false, false, false], 'p2', -1)).toBe(1);
    expect(findTypeaheadMatch(texts, none, 'zzz', 0)).toBe(-1);
    expect(findTypeaheadMatch(texts, none, '', 0)).toBe(-1);
  });
});
