import { describe, expect, it } from 'vitest';
import type { PanelPowerPreset, ScreenCabling } from '../../types/cabling';
import type { PatternConfig } from '../../types/pattern';
import { createCablingSetup, createPanelPower, createPowerRouting } from './defaults';
import { fullPanelSize, knownPanelSize, panelEffects } from './panelUse';
import { makeScreen } from './testScreens';

const size = { physicalWidthMm: 500, physicalHeightMm: 500, panelResX: 176, panelResY: 176 };
const screen = (id: string, patch: Partial<PatternConfig> = {}): PatternConfig => ({
  ...makeScreen(id, 4, 2),
  physicalWidthMm: 500,
  physicalHeightMm: 500,
  panelResX: 128,
  panelResY: 128,
  ...patch,
});
const routed = (edited: boolean): ScreenCabling => ({
  data: null,
  power: { ...createPowerRouting(), edited },
  panelPower: createPanelPower(),
  useMakerFigure: false,
});

describe('panelEffects', () => {
  const cabling = createCablingSetup();

  it('is empty when every screen has the size', () => {
    expect(panelEffects({ screens: [screen('A', size)], size, cabling, canvases: [] })).toEqual([]);
  });

  it('gives the new pixels and speaks of routing only where there is one', () => {
    expect(panelEffects({ screens: [screen('A')], size, cabling, canvases: [] })).toEqual([
      'A becomes 704 x 352 px (was 512 x 256 px).',
      'Columns and rows stay.',
    ]);
    const lines = (edited: boolean) =>
      panelEffects({ screens: [screen('A')], size, cabling: { ...cabling, screens: { A: routed(edited) } }, canvases: [] });
    expect(lines(false)).toContain('The routing is computed again.');
    expect(lines(true)).toContain('Chains drawn by hand stay as drawn: check their load.');
    expect(lines(true)).not.toContain('The routing is computed again.');
  });

  it('says the mm when only they change, if asked', () => {
    const screens = [screen('A', { ...size, physicalHeightMm: 1000 })];
    expect(panelEffects({ screens, size, cabling, canvases: [] })).toEqual(['Columns and rows stay.']);
    expect(panelEffects({ screens, size, cabling, canvases: [], sayMm: true })[0]).toBe('A takes panels of 500 x 500 mm.');
  });

  it('counts chains, removed panels and canvases over several screens', () => {
    const canvases = [
      { id: 'c1', name: 'One', items: [{ id: 'i1', patternId: 'B', x: 0, y: 0 }] },
      { id: 'c2', name: 'Two', items: [{ id: 'i2', patternId: 'C', x: 0, y: 0 }] },
    ];
    const screens = [screen('A', size), screen('B', { removedPanels: ['1,1'] }), screen('C')];
    expect(panelEffects({ screens, size, cabling: { ...cabling, screens: { C: routed(true) } }, canvases })).toEqual([
      '3 screens take panels of 500 x 500 mm, 176 x 176 px.',
      'Columns and rows stay.',
      'Chains drawn by hand stay as drawn: check their load.',
      'Removed panels stay removed.',
      'On 2 canvases they take their new sizes where they stand.',
    ]);
  });
});

describe('the known size of a named panel', () => {
  const preset: PanelPowerPreset = {
    id: 'p',
    name: 'Mine',
    power: { ...createPanelPower(), maxW: 100 },
    size: { widthMm: 500, heightMm: 500, resX: 176, resY: 176 },
  };
  const panel = { ...preset.power, preset: 'Mine' };

  it('needs all four figures', () => {
    expect(fullPanelSize({ widthMm: 500, heightMm: 500, resX: 176, resY: null })).toBeNull();
  });

  it('is found by the name, among own presets and the library', () => {
    expect(knownPanelSize(panel, [preset], null)).toEqual(size);
    expect(knownPanelSize({ ...panel, maxW: 90 }, [preset], null)).toEqual(size);
    const entry = { preset: { ...preset, size: undefined }, widthMm: 500, heightMm: 500, resX: 176, resY: 176 };
    expect(knownPanelSize(panel, [], [entry])).toEqual(size);
    expect(knownPanelSize(panel, [], null)).toBeNull();
    expect(knownPanelSize({ ...panel, preset: '' }, [preset], null)).toBeNull();
  });
});
