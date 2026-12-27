import { describe, expect, it } from 'vitest';
import type { Rect } from '../../types/canvas';
import { placeCard, type CardPlaceInput } from './cardPlace';

const view = { width: 1200, height: 800 };
const card = { width: 300, height: 100 };
const at = (screen: Rect, patch: Partial<CardPlaceInput> = {}) =>
  placeCard({ screen, numbers: { top: 0, left: 0 }, view, card, controls: [], bottom: 120, gap: 16, ...patch });

describe('placeCard', () => {
  it('stands below the screen, centered on it', () => {
    expect(at({ x: 400, y: 200, width: 400, height: 200 })).toEqual({ x: 450, y: 416 });
  });

  it('goes above when there is no room below, past the edge numbers', () => {
    const screen = { x: 400, y: 300, width: 400, height: 450 };
    expect(at(screen)).toEqual({ x: 450, y: 184 });
    expect(at(screen, { numbers: { top: 15, left: 22 } })).toEqual({ x: 450, y: 169 });
  });

  it('goes right, then left of a high screen', () => {
    expect(at({ x: 300, y: 50, width: 400, height: 700 })).toEqual({ x: 716, y: 350 });
    expect(at({ x: 500, y: 50, width: 600, height: 700 })).toEqual({ x: 184, y: 350 });
    expect(at({ x: 500, y: 50, width: 600, height: 700 }, { numbers: { top: 0, left: 22 } })).toEqual({ x: 162, y: 350 });
  });

  it('stays whole in the stage when the screen is partly out of view', () => {
    expect(at({ x: -350, y: 200, width: 400, height: 200 })).toEqual({ x: 4, y: 416 });
    expect(at({ x: 1150, y: 200, width: 400, height: 200 })).toEqual({ x: 896, y: 416 });
  });

  it('slides off a control along the free axis', () => {
    const controls = [{ x: 0, y: 400, width: 500, height: 200 }];
    expect(at({ x: 300, y: 200, width: 400, height: 200 }, { controls })).toEqual({ x: 504, y: 416 });
  });

  it('takes the next side when a control fills the whole band', () => {
    const controls = [{ x: 0, y: 400, width: 1200, height: 200 }];
    expect(at({ x: 300, y: 200, width: 400, height: 200 }, { controls })).toEqual({ x: 350, y: 84 });
  });

  it('lies low in the middle of the stage over a screen that fills it', () => {
    expect(at({ x: -100, y: -100, width: 1500, height: 1000 })).toEqual({ x: 450, y: 576 });
  });

  it('keeps its corner in a stage smaller than the card', () => {
    const tiny = { width: 200, height: 150 };
    expect(at({ x: 0, y: 0, width: 200, height: 150 }, { view: tiny })).toEqual({ x: 4, y: 4 });
  });
});
