/** Where the message of an empty stage is pinned: under the middle of the panels, moving and zooming with them. */
import type { Rect, Size } from '../../types/canvas';
import type { ViewTransform } from '../viewZoom';

/** Between the screen and the card at its natural size. The card and this fit between a fitted screen and the toolbar. */
const GAP = 6;
/** Kept free of the card at the two sides of a narrow stage together. */
const SIDES = 16;

export interface CardPlaceInput {
  /** The box of the panels on the stage, without edge numbers and labels. */
  grid: Rect;
  scale: number;
  /** The scale the screen opens at, at most the one of Fit. */
  open: number;
  /** The scale of the Fit button. */
  fit: number;
  /** The card at its natural size. */
  card: Size;
  stageWidth: number;
}

/** What the size of the card is measured against. */
export type CardReference = Pick<CardPlaceInput, 'open' | 'fit' | 'stageWidth'>;

/**
 * A view set by the user. It keeps the reference of the stage it was last fitted in: the screen keeps its zoom when
 * the window is resized, so the card must keep its size too.
 */
export type StageView = ViewTransform & { reference: CardReference };

/**
 * The top middle of the card and its scale. It has its natural size from the opening view to Fit (they differ on a
 * small screen, where it would get huge) and follows the zoom of the screen beyond them.
 */
export function placeCard({ grid, scale, open, fit, card, stageWidth }: CardPlaceInput): {
  x: number;
  y: number;
  scale: number;
} {
  const zoom = scale <= open ? scale / open : Math.max(1, scale / fit);
  const size = zoom * Math.min(1, (stageWidth - SIDES) / card.width);
  return { x: grid.x + grid.width / 2, y: grid.y + grid.height + GAP * size, scale: size };
}
