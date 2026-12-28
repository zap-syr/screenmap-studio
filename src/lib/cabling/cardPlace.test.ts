import { describe, expect, it } from 'vitest';
import { placeCard } from './cardPlace';

const card = { width: 300, height: 100 };

describe('placeCard', () => {
  it('stands in the middle of the screen at its natural size', () => {
    expect(placeCard({ grid: { x: 100, y: 200, width: 800, height: 400 }, zoom: 1, card })).toEqual({
      x: 500,
      y: 400,
      scale: 1,
    });
  });

  it('keeps its share of the screen at every zoom', () => {
    for (const zoom of [0.05, 0.4, 2, 7]) {
      const grid = { x: 0, y: 0, width: 800 * zoom, height: 400 * zoom };
      expect(placeCard({ grid, zoom, card }).scale).toBeCloseTo(zoom);
    }
  });

  it('takes at most 60% of a narrow or a low screen', () => {
    expect(placeCard({ grid: { x: 0, y: 0, width: 250, height: 900 }, zoom: 1, card }).scale).toBeCloseTo(0.5);
    expect(placeCard({ grid: { x: 0, y: 0, width: 900, height: 50 }, zoom: 1, card }).scale).toBeCloseTo(0.3);
  });

  it('goes out of view with the screen', () => {
    const { x, y } = placeCard({ grid: { x: -900, y: -500, width: 800, height: 400 }, zoom: 1, card });
    expect({ x, y }).toEqual({ x: -500, y: -300 });
  });
});
