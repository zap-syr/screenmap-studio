/** How the message of an empty stage sits on the screen: as if printed in the middle of its panels. */
import type { Rect, Size } from '../../types/canvas';

/** The most of the screen the card takes, across and down. */
const SHARE = 0.6;

export interface CardPlaceInput {
  /** The box of the panels on the stage, without edge numbers and labels. */
  grid: Rect;
  /** The zoom against the fitted one. */
  zoom: number;
  /** The card at its natural size. */
  card: Size;
}

/**
 * The center of the card and its scale. Both limits grow with the zoom, so the card keeps its share of the screen:
 * its natural size at Fit, less on a screen too small for that.
 */
export function placeCard({ grid, zoom, card }: CardPlaceInput): { x: number; y: number; scale: number } {
  return {
    x: grid.x + grid.width / 2,
    y: grid.y + grid.height / 2,
    scale: Math.min(zoom, (SHARE * grid.width) / card.width, (SHARE * grid.height) / card.height),
  };
}
