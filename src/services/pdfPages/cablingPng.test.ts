import { describe, expect, it } from 'vitest';
import { createCablingSetup, createDataRouting, createPowerRouting } from '../../lib/cabling/defaults';
import { CENTER, columns, makeScreen, MX40, PROJECT, routed } from '../../lib/cabling/testScreens';
import { PRINT_NOTICE } from '../../lib/cabling/text';
import type { CablingMode, CablingSetup } from '../../types/cabling';
import type { PatternConfig } from '../../types/pattern';
import { createDefaultPdfMetadata } from '../pdfLayout';
import { buildCablingSheet, FULL_LIST_TEXT, planCablingSheet } from './cablingPng';
import { PAGE_H, PAGE_W, type Measure, type PageItem } from './sheet';

const measure: Measure = (text, size) => text.length * size * 0.5;
const meta = { ...createDefaultPdfMetadata('Arena tour'), date: '2026-12-26' };

function sheet(
  screens: readonly PatternConfig[],
  cabling: CablingSetup,
  screen: PatternConfig,
  mode: CablingMode,
  side: 'front' | 'rear' = 'front',
) {
  const plan = planCablingSheet(screens, cabling, screen, mode, side, 'metric');
  const { layout } = plan.drawing;
  return buildCablingSheet(measure, plan, meta, {
    drawing: { width: layout.width, height: layout.height, hiddenLengths: false },
    logo: null,
  });
}

const words = (items: readonly PageItem[]) => items.flatMap((i) => (i.kind === 'text' ? [i.text] : [])).join(' ');

/** Every box and text starts on the sheet, and the drawing ends on it. */
const inside = (items: readonly PageItem[]) =>
  items.every((item) => {
    if (item.kind === 'line') return item.y1 <= PAGE_H && item.x2 <= PAGE_W;
    if (item.kind === 'text') return item.x >= 0 && item.x <= PAGE_W && item.y >= 0 && item.y <= PAGE_H;
    const { x, y, w, h } = item.box;
    return x >= 0 && y >= 0 && w > 0 && h > 0 && x + w <= PAGE_W + 0.5 && y + h <= PAGE_H + 0.5;
  });

describe('the sheet of a cabling picture', () => {
  const cabling = routed([CENTER], MX40);

  it('has the title, the side, the list and the title block', () => {
    const items = sheet(PROJECT, cabling, CENTER, 'data');
    const said = words(items);
    for (const text of ['CENTER - Data cabling', 'FRONT VIEW', 'Arena tour', 'Controller', 'Port', '26 Dec 2026']) {
      expect(said).toContain(text);
    }
    expect(said).not.toContain('Page');
    expect(said).not.toContain(PRINT_NOTICE.slice(0, 30));
    expect(items.filter((i) => i.kind === 'image')).toHaveLength(1);
    expect(inside(items)).toBe(true);
    expect(words(sheet(PROJECT, cabling, CENTER, 'data', 'rear'))).toContain('REAR VIEW');
  });

  it('keeps the whole notice and the list on a power sheet', () => {
    const setup = routed([CENTER], MX40);
    setup.screens[CENTER.id]!.power = createPowerRouting();
    const items = sheet(PROJECT, setup, CENTER, 'power');
    expect(words(items)).toContain('inrush and leakage are not calculated.');
    expect(words(items)).toContain('C9');
    expect(words(items)).not.toContain(FULL_LIST_TEXT);
    expect(inside(items)).toBe(true);
  });

  it('drops a list it cannot hold and says where it is', () => {
    const wide = makeScreen('WIDE', 90, 4);
    const chains = Array.from({ length: 45 }, (_, i) => ({ panels: columns(4, [i + 1]), port: null }));
    const manual = routed([wide], MX40, undefined, createDataRouting({ edited: true, chains }));
    const items = sheet([wide], manual, wide, 'data');
    expect(words(items)).toContain(FULL_LIST_TEXT);
    expect(words(items)).not.toContain('First (row,col)');
    expect(inside(items)).toBe(true);
  });

  it('stays on the sheet for a tall screen, a long name and no controller', () => {
    const tall = makeScreen(`${'Very long name '.repeat(20)}Wall`, 4, 30);
    const items = sheet([tall], routed([tall], MX40), tall, 'data');
    expect(inside(items)).toBe(true);
    const none = sheet([tall], { ...createCablingSetup(), screens: routed([tall], MX40).screens }, tall, 'power');
    expect(inside(none)).toBe(true);
  });
});
