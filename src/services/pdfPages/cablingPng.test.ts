import { describe, expect, it } from 'vitest';
import { createCablingSetup, createDataRouting, createPowerRouting } from '../../lib/cabling/defaults';
import { CENTER, columns, makeScreen, MX40, PROJECT, routed } from '../../lib/cabling/testScreens';
import { PRINT_NOTICE } from '../../lib/cabling/text';
import type { CablingMode, CablingSetup } from '../../types/cabling';
import type { PatternConfig } from '../../types/pattern';
import { createDefaultPdfMetadata } from '../pdfLayout';
import type { Alert } from './cabling';
import { buildCablingSheet, fitSheetAlerts, FULL_LIST_TEXT, planCablingSheet } from './cablingPng';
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

  it('gives up only errors when the lines under the drawing run out, and counts what is left out', () => {
    const error = (i: number, count = 1): Alert => ({
      lead: 'Error:', text: `C${i} is above the limit.`, bold: true, count, kind: 'errors',
    });
    const loose: Alert = { lead: 'Error:', text: '12 panels are not connected.', bold: true, count: 1, kind: 'loose' };
    const warning: Alert = { lead: 'Warning:', text: 'C9 is near the limit.', count: 1, kind: 'warnings' };
    const alerts = [error(1), error(2, 3), error(3), error(4), loose, warning, { ...warning, text: 'Phases differ.' }];
    const said = (room: number) => fitSheetAlerts(measure, alerts, room).map((note) => note.text);
    const kept = ['12 panels are not connected.', 'C9 is near the limit.', 'Phases differ.'];
    expect(said(7)).toHaveLength(7);
    expect(said(5)).toEqual(['C1 is above the limit.', '5 more errors: Export PDF', ...kept]);
    expect(said(4)).toEqual(['6 errors: Export PDF', ...kept]);
  });

  it('writes the load of a circuit far above the limit whole, also in the short lists', () => {
    const wide = makeScreen('WIDE', 40, 6);
    const chains = Array.from({ length: 20 }, (_, i) => ({
      panels: columns(6, [2 * i + 1, 2 * i + 2]), circuit: null, phase: null,
    }));
    const setup = routed([wide], MX40);
    const own = setup.screens[wide.id]!;
    own.power = createPowerRouting({ edited: true, chains });
    own.panelPower = { ...own.panelPower, maxW: 3000 };
    // About as wide as the bold digits of the sheet font
    const wider: Measure = (text, size) => text.length * size * 0.58;
    const plan = planCablingSheet([wide], setup, wide, 'power', 'front', 'metric');
    const { width, height } = plan.drawing.layout;
    const items = buildCablingSheet(wider, plan, meta, {
      drawing: { width, height, hiddenLengths: false }, logo: null,
    });
    const loads = items.flatMap((i) => (i.kind === 'text' && /^\d{3,}%/.test(i.text) ? [i.text] : []));
    expect(loads).toHaveLength(20);
    for (const load of loads) expect(load).toMatch(/^\d{4}% OVER$/);
  });

  it('gives the dotted jumpers a sign in the legend only when the sheet has one', () => {
    expect(words(sheet(PROJECT, cabling, CENTER, 'data'))).not.toContain('passes panels by');
    const screen = makeScreen('GAP', 4, 2);
    const setup = routed([screen], MX40, undefined, createDataRouting({
      edited: true, chains: [{ panels: ['1,1', '1,4'], port: null }],
    }));
    expect(words(sheet([screen], setup, screen, 'data'))).toContain('passes panels by');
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
