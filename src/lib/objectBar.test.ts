import { describe, expect, it } from 'vitest';
import {
  OBJECT_BAR_GAP, OBJECT_BAR_HEIGHT, placeHeldBar, placeObjectBar, type BarPlaceInput,
} from './objectBar';

const view = { width: 800, height: 600 };
const target = { x: 300, y: 200, width: 100, height: 100 };
const input = (extra: Partial<BarPlaceInput> = {}): BarPlaceInput => ({ target, view, width: 200, ...extra });
const ABOVE = target.y - OBJECT_BAR_GAP - OBJECT_BAR_HEIGHT;
const BELOW = target.y + target.height + OBJECT_BAR_GAP;

describe('a bar with a focused field', () => {
  const held = { place: placeObjectBar(input())!, view: '1' };
  const moved = input({ target: { ...target, x: 500 } });

  it('stays while its object moves, but not outside the stage', () => {
    expect(placeHeldBar(held, '1', moved)).toEqual({ place: held.place, held });
    expect(placeHeldBar(held, '1', { ...moved, width: 700 }).place?.x).toBe(800 - 4 - 700);
  });

  it('follows its object on another view, and goes with it out of sight', () => {
    const next = placeHeldBar(held, '2', moved);
    expect(next.place).toEqual(placeObjectBar(moved));
    expect(next.held).toEqual({ place: next.place, view: '2' });
    expect(placeHeldBar(held, '2', input({ target: { ...target, x: 900 } }))).toEqual({ place: null, held: null });
  });
});

describe('placeObjectBar', () => {
  it('stands centered above the object', () => {
    expect(placeObjectBar(input())).toEqual({ x: 250, y: ABOVE, side: 'above' });
  });

  it('goes over its own caption and the header above that', () => {
    const caption = { x: 300, y: 182, width: 80, height: 16 };
    const header = { x: 200, y: 140, width: 400, height: 22 };
    expect(placeObjectBar(input({ own: [header, caption] }))).toEqual({
      x: 250,
      y: header.y - OBJECT_BAR_GAP - OBJECT_BAR_HEIGHT,
      side: 'above',
    });
  });

  it('ignores a header far above', () => {
    const header = { x: 200, y: 20, width: 400, height: 22 };
    expect(placeObjectBar(input({ own: [header] }))?.y).toBe(ABOVE);
  });

  it('slides past a neighbor beside it while it stays over the object', () => {
    const neighbor = { x: 420, y: 150, width: 100, height: 100 };
    const place = placeObjectBar(input({ avoid: [neighbor] }));
    expect(place).toEqual({ x: 420 - 4 - 200, y: ABOVE, side: 'above' });
  });

  it('goes below when something lies right above', () => {
    const neighbor = { x: 0, y: 100, width: 800, height: 90 };
    expect(placeObjectBar(input({ avoid: [neighbor] }))).toEqual({ x: 250, y: BELOW, side: 'below' });
  });

  it('goes below a screen at the top edge', () => {
    const top = { ...target, y: 10 };
    expect(placeObjectBar(input({ target: top }))?.side).toBe('below');
  });

  it('docks when there is no room above or below', () => {
    const large = { x: -100, y: -100, width: 1000, height: 800 };
    expect(placeObjectBar(input({ target: large }))).toEqual({ x: 300, y: 600 - 56 - 28, side: 'dock' });
  });

  it('docks when neighbors take both places', () => {
    const avoid = [
      { x: 0, y: 100, width: 800, height: 90 },
      { x: 0, y: 310, width: 800, height: 90 },
    ];
    expect(placeObjectBar(input({ avoid }))?.side).toBe('dock');
  });

  it('is hidden with an object panned out of the view', () => {
    expect(placeObjectBar(input({ target: { ...target, x: 900 } }))).toBeNull();
    expect(placeObjectBar(input({ target: { ...target, y: -200 } }))).toBeNull();
  });

  it('stays inside the view beside an object at its edge', () => {
    const edge = { ...target, x: -60 };
    expect(placeObjectBar(input({ target: edge }))).toEqual({ x: 4, y: ABOVE, side: 'above' });
  });
});
