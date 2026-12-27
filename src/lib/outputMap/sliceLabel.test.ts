import { describe, expect, it } from 'vitest';
import { LABEL_INSET, getPartMark, getTopMark, placeSliceLabel, type LabelText } from './sliceLabel';

const TEXT: LabelText = {
  nameWidth: 40,
  joinWidth: 8,
  details: [
    { text: 'long', width: 140 },
    { text: 'short', width: 70 },
  ],
};
const slice = (width: number, height: number) => ({ x: 100, y: 200, width, height });

describe('placeSliceLabel', () => {
  it('puts name and details on one line in the top left corner', () => {
    expect(placeSliceLabel(slice(400, 300), TEXT)).toMatchObject({
      x: 100 + LABEL_INSET,
      y: 200 + LABEL_INSET,
      width: 40 + 8 + 140 + 16,
      height: 22,
      line: 'long',
      inline: true,
      wholeName: true,
    });
  });

  it('takes two lines when one is too narrow, keeping the longest detail', () => {
    expect(placeSliceLabel(slice(180, 300), TEXT)).toMatchObject({ line: 'long', inline: false, height: 36 });
  });

  it('has one line with a shorter detail where there is no height for two', () => {
    expect(placeSliceLabel(slice(180, 39), TEXT)).toMatchObject({ line: 'short', inline: true });
  });

  it('shows the name alone, then nothing', () => {
    expect(placeSliceLabel(slice(60, 300), TEXT)).toMatchObject({ line: undefined, height: 20, wholeName: true });
    expect(placeSliceLabel(slice(50, 300), TEXT)).toMatchObject({ line: undefined, wholeName: false });
    expect(placeSliceLabel(slice(30, 300), TEXT)).toBeNull();
    expect(placeSliceLabel(slice(400, 23), TEXT)).toBeNull();
  });

  it('keeps the name where it is when the details change', () => {
    for (const [width, height] of [[400, 300], [180, 300], [180, 39], [60, 60]] as const) {
      const all = placeSliceLabel(slice(width, height), TEXT)!;
      const fewer = placeSliceLabel(slice(width, height), { ...TEXT, details: TEXT.details.slice(1) })!;
      expect([fewer.x, fewer.y, fewer.padding]).toEqual([all.x, all.y, all.padding]);
    }
  });

  it('stays clear of the mark of the screen top on each side', () => {
    const rect = slice(300, 200);
    for (const rotation of [0, 90, 180, 270] as const) {
      const mark = getTopMark(rect, rotation)!;
      const label = placeSliceLabel(rect, TEXT, mark)!;
      const { band, side } = mark;
      expect(label.x).toBeGreaterThanOrEqual(rect.x + (side === 'left' ? band : 0));
      expect(label.y).toBeGreaterThanOrEqual(rect.y + (side === 'top' ? band : 0));
      expect(label.x + label.width).toBeLessThanOrEqual(rect.x + rect.width - (side === 'right' ? band : 0));
      expect(label.y + label.height).toBeLessThanOrEqual(rect.y + rect.height - (side === 'bottom' ? band : 0));
    }
  });
});

describe('getPartMark', () => {
  it('concerns only the part along the marked side', () => {
    const whole = slice(300, 200);
    const mark = getTopMark(whole, 90);
    expect(getPartMark(mark, { ...whole, width: 100 }, whole)).toBeUndefined();
    expect(getPartMark(mark, { ...whole, x: 200, width: 200 }, whole)).toBe(mark);
  });
});
