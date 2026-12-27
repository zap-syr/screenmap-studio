/** Measures the texts of a slice label; its place is worked out in lib/outputMap/sliceLabel. */
import Konva from 'konva';
import { placeSliceLabel, type TopMark } from '../../lib/outputMap/sliceLabel';
import type { Rect } from '../../types/canvas';

export const NAME_FONT = 12;
export const DETAILS_FONT = 11;
export const JOIN = ', ';
const nameMeter = new Konva.Text({ fontSize: NAME_FONT, fontStyle: 'bold' });
const detailsMeter = new Konva.Text({ fontSize: DETAILS_FONT });
const detailsWidth = (text: string) => Math.ceil(detailsMeter.measureSize(text).width) + 1;

/** The label of a slice of this size; null when there is no room for any of it. */
export function getLabelLayout(slice: Rect, name: string, details: readonly string[], mark?: TopMark) {
  const nameWidth = Math.ceil(nameMeter.measureSize(name).width);
  const layout = placeSliceLabel(
    slice,
    {
      // A spare pixel, or the text may be cut by its own box
      nameWidth: nameWidth + 1,
      joinWidth: detailsWidth(JOIN) - 1,
      details: details.map((text) => ({ text, width: detailsWidth(text) })),
    },
    mark,
  );
  return layout && { ...layout, nameWidth };
}
