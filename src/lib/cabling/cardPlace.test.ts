import { describe, expect, it } from 'vitest';
import { placeCard, type CardPlaceInput } from './cardPlace';

const grid = { x: 100, y: 200, width: 800, height: 400 };
const at = (patch: Partial<CardPlaceInput> = {}) =>
  placeCard({ grid, scale: 1, open: 1, fit: 1, card: { width: 500, height: 70 }, stageWidth: 1200, ...patch });

describe('placeCard', () => {
  it('stands under the middle of the screen at its natural size', () => {
    expect(at()).toEqual({ x: 500, y: 606, scale: 1 });
  });

  it('shrinks with the screen below the opening view, the gap too', () => {
    expect(at({ scale: 0.25 })).toEqual({ x: 500, y: 601.5, scale: 0.25 });
  });

  it('keeps its natural size from the opening view to Fit', () => {
    for (const scale of [1, 2, 4]) expect(at({ scale, fit: 4 }).scale).toBe(1);
  });

  it('grows with the screen beyond Fit', () => {
    expect(at({ scale: 3, fit: 1.5 }).scale).toBe(2);
    expect(at({ scale: 0.8, open: 0.4, fit: 0.4 }).scale).toBe(2);
  });

  it('is whole in a stage narrower than itself', () => {
    expect(at({ stageWidth: 416 }).scale).toBeCloseTo(0.8);
    expect(at({ stageWidth: 416, scale: 0.5 }).scale).toBeCloseTo(0.4);
  });

  it('leaves the stage with the screen', () => {
    const { x, y } = at({ grid: { x: -900, y: -500, width: 800, height: 400 } });
    expect({ x, y }).toEqual({ x: -500, y: -94 });
  });
});
