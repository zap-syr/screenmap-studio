/** Where the label of a slice goes and how much of it fits (stage px). */
import Konva from 'konva';
import { getScreenTopSide } from '../../lib/outputMap/geometry';
import type { Rect } from '../../types/canvas';
import type { SliceRotation } from '../../types/outputMap';

export const TOP_BAR = 4;
export const TOP_FONT = 11;
/** A slice with less than this on either side has the bar alone, without "screen top". */
export const TOP_NAME_ROOM = 72;
export const NAME_FONT = 12;
export const DETAILS_FONT = 11;
const nameMeter = new Konva.Text({ fontSize: NAME_FONT, fontStyle: 'bold' });
const detailsMeter = new Konva.Text({ fontSize: DETAILS_FONT });

/** What of a slice is beside the mark of its screen's top, where that stands upright at a side. */
function besideTopMark(rect: Rect, rotation: SliceRotation): Rect {
  const side = getScreenTopSide(rotation);
  if ((side !== 'left' && side !== 'right') || rect.width < 16 || rect.height < 16) return rect;
  // The bar, and with room for it the plate of "screen top" next to it
  const band = Math.min(rect.width, rect.height) >= TOP_NAME_ROOM ? 4 + TOP_BAR + TOP_FONT + 2 : 2 + TOP_BAR;
  return { ...rect, x: side === 'left' ? rect.x + band : rect.x, width: rect.width - band };
}

/** The label of a slice of this size; null when there is no room for any of it. */
export function getLabelLayout(slice: Rect, name: string, details: readonly string[], mark?: SliceRotation) {
  const rect = mark === undefined ? slice : besideTopMark(slice, mark);
  const nameWidth = Math.ceil(nameMeter.measureSize(name).width) + 1;
  const small = rect.width < nameWidth + 16 || rect.height < 48;
  const padding = small ? { x: 4, y: 2 } : { x: 8, y: 3 };
  const room = rect.width - 4 - padding.x * 2;
  if (room < 20 || rect.height < 20) return null;
  const line =
    rect.height < 40
      ? undefined
      : details.map((text) => ({ text, width: Math.ceil(detailsMeter.measureSize(text).width) + 1 })).find((d) => d.width <= room);
  const inner = Math.min(room, Math.max(nameWidth, line?.width ?? 0));
  const width = inner + padding.x * 2;
  const height = 16 + (line ? 14 : 0) + padding.y * 2;
  return {
    x: rect.x + (rect.width - width) / 2,
    y: rect.y + (rect.height - height) / 2,
    width,
    height,
    padding,
    inner,
    line: line?.text,
    /** The name is shown whole. */
    wholeName: nameWidth <= room,
  };
}
