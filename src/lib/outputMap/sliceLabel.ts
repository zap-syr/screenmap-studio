/** Where the label of a slice goes and how much of it fits (stage px); the text widths are measured by the caller. */
import type { Rect } from '../../types/canvas';
import type { SliceRotation } from '../../types/outputMap';
import { getScreenTopSide, type Side } from './geometry';

export const TOP_BAR = 4;
export const TOP_FONT = 11;
/** A slice with less than this on either side has the bar alone, without "screen top". */
export const TOP_NAME_ROOM = 72;
/** Keeps the border of the slice and the outline of the selection visible. */
export const LABEL_INSET = 4;
/** Between the mark of the screen's top and the label. */
const MARK_GAP = 2;
export const LINE_HEIGHT = 16;
export const SECOND_LINE_HEIGHT = 14;

/** The strip along one side of a slice that the mark of its screen's top takes. */
export interface TopMark {
  side: Side;
  band: number;
}

export function getTopMark(slice: Rect, rotation: SliceRotation): TopMark | undefined {
  if (slice.width < 16 || slice.height < 16) return undefined;
  // The bar, and with room for it the plate of "screen top" next to it
  const band = Math.min(slice.width, slice.height) >= TOP_NAME_ROOM ? 4 + TOP_BAR + TOP_FONT + 2 : 2 + TOP_BAR;
  return { side: getScreenTopSide(rotation), band };
}

/** The mark as it concerns a part of the slice: only a part along that side has any of it. */
export function getPartMark(mark: TopMark | undefined, part: Rect, slice: Rect): TopMark | undefined {
  if (!mark) return undefined;
  const gap = {
    top: part.y - slice.y,
    left: part.x - slice.x,
    bottom: slice.y + slice.height - (part.y + part.height),
    right: slice.x + slice.width - (part.x + part.width),
  }[mark.side];
  return gap < 1 ? mark : undefined;
}

export interface LabelText {
  nameWidth: number;
  /** What joins the name and the details on one line. */
  joinWidth: number;
  /** The longest first. */
  details: readonly { text: string; width: number }[];
}

/**
 * The label in the top left corner of a slice, clear of the middle of the picture; null when there is no room for
 * any of it. Where the name stands does not depend on the details, which change with the selection.
 */
export function placeSliceLabel(slice: Rect, { nameWidth, joinWidth, details }: LabelText, mark?: TopMark) {
  const taken = (side: Side) => (mark?.side === side ? mark.band : 0);
  const margin = (side: Side) => (mark?.side === side ? mark.band + MARK_GAP : LABEL_INSET);
  const freeWidth = slice.width - taken('left') - taken('right');
  const freeHeight = slice.height - taken('top') - taken('bottom');

  const small = freeWidth < nameWidth + 16 + LABEL_INSET * 2 || freeHeight < 48;
  const padding = small ? { x: 4, y: 2 } : { x: 8, y: 3 };
  const room = freeWidth - LABEL_INSET * 2 - padding.x * 2;
  if (room < 20 || freeHeight < LINE_HEIGHT + padding.y * 2 + LABEL_INSET) return null;

  const joined = (d: { width: number }) => nameWidth + joinWidth + d.width;
  // With height for a second line the longest detail wins, and it stands beside the name only if it fits there
  const tall = freeHeight >= 40;
  const detail = details.find((d) => (tall ? d.width : joined(d)) <= room);
  const inline = detail !== undefined && joined(detail) <= room;
  const second = detail !== undefined && !inline;
  const inner = inline ? joined(detail) : Math.min(room, Math.max(nameWidth, detail?.width ?? 0));

  return {
    x: slice.x + margin('left'),
    y: slice.y + margin('top'),
    width: inner + padding.x * 2,
    height: LINE_HEIGHT + (second ? SECOND_LINE_HEIGHT : 0) + padding.y * 2,
    padding,
    inner,
    line: detail?.text,
    /** The details follow the name on its line. */
    inline,
    /** The name is shown whole. */
    wholeName: nameWidth <= room,
  };
}
