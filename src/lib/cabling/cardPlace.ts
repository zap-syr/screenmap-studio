/** Where the card of wiring by hand stands on the stage. All values are px of the stage container. */
import type { Rect, Size } from '../../types/canvas';
import { nearestFree } from '../objectBar';

/** Kept free at the edges of the stage and around its controls. */
const EDGE = 4;

export interface CardPlaceInput {
  /** The screen with its labels. */
  screen: Rect;
  /** What stands above and left of the screen box (edge numbers); the card is centered without it. */
  numbers: { top: number; left: number };
  view: Size;
  card: Size;
  controls: readonly Rect[];
  /** Height of the band of captions and the zoom toolbar at the bottom. */
  bottom: number;
  /** Between the screen and the card beside it. */
  gap: number;
}

/**
 * Below the screen, else above, right or left of it: the first that is whole in the stage and clear of the screen
 * and the controls. Else over the screen, low in the free area, so that it covers few panels.
 */
export function placeCard({ screen, numbers, view, card, controls, bottom, gap }: CardPlaceInput): { x: number; y: number } {
  const maxX = view.width - EDGE - card.width;
  const maxY = view.height - EDGE - card.height;

  const beside = (y: number) => {
    if (y < EDGE || y > maxY) return null;
    const blocked = controls
      .filter((r) => r.y - EDGE < y + card.height && r.y + r.height + EDGE > y)
      .map((r) => [r.x - EDGE - card.width, r.x + r.width + EDGE] as const);
    const x = nearestFree(screen.x + (screen.width - card.width) / 2, EDGE, maxX, blocked);
    return x === null ? null : { x, y };
  };
  const aside = (x: number) => {
    if (x < EDGE || x > maxX) return null;
    const blocked = controls
      .filter((r) => r.x - EDGE < x + card.width && r.x + r.width + EDGE > x)
      .map((r) => [r.y - EDGE - card.height, r.y + r.height + EDGE] as const);
    const y = nearestFree(screen.y + (screen.height - card.height) / 2, EDGE, maxY, blocked);
    return y === null ? null : { x, y };
  };

  const place =
    beside(screen.y + screen.height + gap) ??
    beside(screen.y - numbers.top - gap - card.height) ??
    aside(screen.x + screen.width + gap) ??
    aside(screen.x - numbers.left - gap - card.width) ?? {
      x: (view.width - card.width) / 2,
      y: view.height - bottom - EDGE - card.height,
    };
  return { x: Math.round(Math.max(EDGE, place.x)), y: Math.round(Math.max(EDGE, place.y)) };
}
