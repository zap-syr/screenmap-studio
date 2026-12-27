import { describe, expect, it } from 'vitest';
import type { PanelPowerPreset } from '../../../types/cabling';
import { createPanelPower } from '../defaults';
import { BUILT_IN_PANEL_PRESETS, parsePresets, serializePresets } from '../panelPresets';
import { filterEntries, libraryEntries, ownEntry, sortEntries, type LibraryFilter } from './catalog';
import { PANEL_LIBRARY } from './index';
import { COLUMNS, parsePanels } from './parse';

const entries = libraryEntries(PANEL_LIBRARY);
const byId = (id: string) => entries.find((e) => e.preset.id === `builtin:${id}`)!;
const all: LibraryFilter = { query: '', pitch: 'any', use: 'any' };
const ids = () => {
  let n = 0;
  return () => `id${n++}`;
};

describe('the parser', () => {
  const row = (cells: string[]) => [...cells, ...Array<string>(COLUMNS - cells.length).fill('')].join('|');

  it('reads headers, empty cells and repeated cells', () => {
    const [a, b] = parsePanels(
      `\n## Maker A\n# S1\n${row(['a', 'A', 'curve', '2.6', '500'])}\n# S2\n${row(['b', 'B', '^', '^', ''])}\n`,
    );
    expect(a).toMatchObject({ manufacturer: 'Maker A', series: 'S1', pitchMm: 2.6, widthMm: 500, maxW: null });
    expect(b).toMatchObject({ series: 'S2', version: 'curve', pitchMm: 2.6, widthMm: null, status: 'maker' });
  });

  it('refuses a row with a missing cell', () => {
    expect(() => parsePanels('## A\nx|y')).toThrow();
  });
});

describe('the library', () => {
  it('holds every row of the research, each under an id and a name of its own', () => {
    expect(PANEL_LIBRARY).toHaveLength(448);
    expect(new Set(PANEL_LIBRARY.map((p) => p.id)).size).toBe(448);
    expect(new Set(entries.map((e) => e.preset.name)).size).toBe(448);
    for (const p of PANEL_LIBRARY) {
      for (const n of [p.pitchMm, p.widthMm, p.heightMm, p.resX, p.resY, p.weightKg, p.maxW, p.avgW]) {
        expect(n === null || (Number.isFinite(n) && n > 0)).toBe(true);
      }
      expect(p.source).not.toBe('');
    }
  });

  it('gives presets that a preset file takes as they are', () => {
    const presets = entries.map((e) => e.preset);
    for (let at = 0; at < presets.length; at += 400) {
      const read = parsePresets(serializePresets(presets.slice(at, at + 400)), ids());
      expect(read).toMatchObject({ ok: true, warnings: [] });
    }
  });

  it('holds the built-in presets of Settings under their ids, figure for figure', () => {
    for (const preset of BUILT_IN_PANEL_PRESETS) {
      const entry = entries.find((e) => e.preset.id === preset.id)!;
      expect(entry.preset).toEqual({ id: preset.id, name: preset.name, power: preset.power });
      expect(entry.status).toBe(preset.status);
      expect(entry.note).toBe(preset.note ?? '');
    }
  });

  it('keeps the note on the voltage beside the figures of ROE and Absen', () => {
    const chains = entries.filter((e) => (e.brand === 'ROE' || e.brand === 'Absen') && (e.chain230 ?? e.chain120));
    expect(chains.length).toBeGreaterThan(0);
    for (const e of chains) expect(e.note).toContain('220 / 110 V');
  });

  it('names a ROE model within its series and tells versions apart', () => {
    expect(byId('roe-rb26f').preset.name).toBe('ROE Ruby RB2.6F');
    expect(byId('roe-bm2').model).toBe('Black Marble BM2 Matte / BM2V2');
    expect(byId('absen-jp5-pro-500').preset.name).toBe('Absen JP5 Pro (500x500)');
    expect(byId('roe-gp26-4in1').hint).toBe('');
    expect(byId('aoto-rm15c').hint).toBe('curve');
  });

  it('shows no two panels alike in the list', () => {
    const rows = entries.map((e) => [e.brand, e.series, e.model, e.hint, e.pitchMm, e.widthMm, e.heightMm].join('|'));
    expect(rows.filter((row, i) => rows.indexOf(row) !== i)).toEqual([]);
  });
});

describe('search and filters', () => {
  const own: PanelPowerPreset = {
    id: 'o',
    name: 'Stock P2.6',
    power: createPanelPower({ maxW: 180 }),
    size: { widthMm: 500, resX: 192 },
  };

  it('looks for every word in manufacturer, model and pitch', () => {
    const { hits } = filterEntries(entries, { ...all, query: 'roe 2.6 ruby' });
    expect(hits.length).toBeGreaterThan(0);
    expect(hits.every((e) => e.brand === 'ROE' && e.series === 'Ruby')).toBe(true);
    expect(filterEntries(entries, { ...all, query: 'xr500' }).hits).toEqual([]);
  });

  it('takes the pitch of an own preset from its width and resolution', () => {
    expect(ownEntry(own).pitchMm).toBe(2.604);
    expect(filterEntries([ownEntry(own)], { ...all, pitch: '2' }).hits).toHaveLength(1);
    expect(filterEntries([ownEntry(own)], { ...all, pitch: '3' }).hits).toHaveLength(0);
  });

  it('never guesses indoor or outdoor', () => {
    const { hits, unstated } = filterEntries([ownEntry(own), ...entries], { ...all, use: 'out' });
    expect(hits.every((e) => e.use.includes('out'))).toBe(true);
    expect(unstated).toBe(entries.filter((e) => e.use === '').length + 1);
  });

  it('sorts both ways with a missing figure last', () => {
    const list = [byId('roe-rb26f'), ownEntry({ ...own, power: createPanelPower() }), byId('roe-cb5-mkii')];
    const names = (down: boolean) => sortEntries(list, { key: 'maxW', down }).map((e) => e.maxW);
    expect(names(false)).toEqual([215, 480, null]);
    expect(names(true)).toEqual([480, 215, null]);
    expect(sortEntries(list, null)).toEqual(list);
  });
});
