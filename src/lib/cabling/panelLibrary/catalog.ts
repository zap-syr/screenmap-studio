// What the Panel library window lists: the rows of the library and the user's own presets in one form, with the
// search, the filters and the order of the list. Pure; part of the lazy chunk of the library.
import type { PanelPowerPreset } from '../../../types/cabling';
import { createPanelPower } from '../defaults';
import type { PresetStatus } from '../panelPresets';
import type { LibraryPanel } from './parse';

export const OWN_BRAND = 'Yours';

export interface PanelEntry {
  own: boolean;
  brand: string; // Manufacturer as the lists name it
  series: string;
  model: string;
  hint: string; // What the model name alone does not tell, said behind it in a row
  version: string;
  pitchMm: number | null;
  widthMm: number | null;
  heightMm: number | null;
  resX: number | null;
  resY: number | null;
  weightKg: number | null;
  maxW: number | null;
  avgW: number | null;
  use: string;
  voltage: string;
  connector: string;
  chain230: number | null;
  chain120: number | null;
  chainVolts: string; // The mains voltages the two figures are stated for
  source: string;
  status: PresetStatus | null; // null: entered by the user
  note: string;
  preset: PanelPowerPreset; // What "Use panel" takes
}

const BRANDS: Record<string, string> = { 'ROE Visual': 'ROE', 'Leyard / Planar': 'Leyard' };

/** ROE names a model within its series ("Ruby", "RB2.6F"); everyone else writes a model that stands alone. */
function modelName({ manufacturer, series, model }: LibraryPanel): string {
  if (manufacturer !== 'ROE Visual') return model;
  const family = series.replace(/ \(.*\)$| MKII$/, '');
  return model.startsWith(family) ? model : `${family} ${model}`;
}

/** The parts of the version note that neither the model nor the size column already say. */
function versionHint(version: string, model: string): string {
  return version
    .split(', ')
    .filter((part) => part !== '' && !/^\d+x\d+$/.test(part) && !model.toLowerCase().includes(part.toLowerCase()))
    .join(', ');
}

/** The word of the app, also in the notes of the data. */
const manufacturerWord = (text: string) => text.replace(/\bmaker\b/g, 'manufacturer').replace(/\bmaker's\b/g, "manufacturer's");

export function libraryEntries(panels: readonly LibraryPanel[]): PanelEntry[] {
  const names = panels.map((p) => `${BRANDS[p.manufacturer] ?? p.manufacturer} ${modelName(p)}`);
  const seen = new Map<string, number>();
  for (const name of names) seen.set(name, (seen.get(name) ?? 0) + 1);
  return panels.map((panel, i) => {
    const brand = BRANDS[panel.manufacturer] ?? panel.manufacturer;
    const model = modelName(panel);
    // Two versions under one name are told apart by the note, also in the preset field and the printed plan
    const name = seen.get(names[i]!)! > 1 ? `${names[i]} (${panel.version})` : names[i]!;
    const { preset: _, ...power } = createPanelPower({
      maxW: panel.maxW,
      avgW: panel.avgW,
      weightKg: panel.weightKg,
      makerChain230: panel.chain230,
      makerChain120: panel.chain120,
      source: panel.source,
    });
    return {
      own: false,
      brand,
      series: panel.series,
      model,
      hint: versionHint(panel.version, model),
      version: panel.version,
      pitchMm: panel.pitchMm,
      widthMm: panel.widthMm,
      heightMm: panel.heightMm,
      resX: panel.resX,
      resY: panel.resY,
      weightKg: panel.weightKg,
      maxW: panel.maxW,
      avgW: panel.avgW,
      use: panel.use,
      voltage: panel.voltage,
      connector: panel.connector,
      chain230: panel.chain230,
      chain120: panel.chain120,
      chainVolts: brand === 'ROE' || brand === 'Absen' ? '220 / 110 V' : '230 / 120 V',
      source: panel.source,
      status: panel.status,
      note: manufacturerWord(panel.note),
      preset: { id: `builtin:${panel.id}`, name, power },
    };
  });
}

export function ownEntry(preset: PanelPowerPreset): PanelEntry {
  const { power, size = {} } = preset;
  const pitch = size.widthMm && size.resX ? Math.round((size.widthMm / size.resX) * 1000) / 1000 : null;
  return {
    own: true,
    brand: OWN_BRAND,
    series: '',
    model: preset.name,
    hint: '',
    version: '',
    pitchMm: pitch,
    widthMm: size.widthMm ?? null,
    heightMm: size.heightMm ?? null,
    resX: size.resX ?? null,
    resY: size.resY ?? null,
    weightKg: power.weightKg,
    maxW: power.maxW,
    avgW: power.avgW,
    use: '',
    voltage: '',
    connector: `${power.connectorA} A`,
    chain230: power.makerChain230,
    chain120: power.makerChain120,
    chainVolts: '230 / 120 V',
    source: power.source,
    status: null,
    note: '',
    preset,
  };
}

/** Every word of the search is somewhere in the manufacturer, the model or the pitch. */
export function matchesSearch(entry: PanelEntry, query: string): boolean {
  const text = [
    entry.brand, entry.series, entry.model, entry.version, entry.pitchMm ?? '',
  ].join(' ').toLowerCase();
  return query.toLowerCase().split(/\s+/).every((word) => text.includes(word));
}

export const PITCH_RANGES = [
  { key: 'any', label: 'Any pitch', from: 0, below: Infinity },
  { key: 'fine', label: 'Under 2.0 mm', from: 0, below: 2 },
  { key: '2', label: '2.0 to 2.9 mm', from: 2, below: 3 },
  { key: '3', label: '3.0 to 3.9 mm', from: 3, below: 4 },
  { key: '4', label: '4.0 to 5.9 mm', from: 4, below: 6 },
  { key: 'coarse', label: '6.0 mm and up', from: 6, below: Infinity },
] as const;

export type PitchRangeKey = (typeof PITCH_RANGES)[number]['key'];
export type UseFilter = 'any' | 'in' | 'out';

export interface LibraryFilter {
  query: string;
  pitch: PitchRangeKey;
  use: UseFilter;
}

/**
 * The entries that pass, and how many are left out only because nothing says whether they are for indoors or
 * outdoors.
 */
export function filterEntries(entries: readonly PanelEntry[], { query, pitch, use }: LibraryFilter) {
  const range = PITCH_RANGES.find((r) => r.key === pitch)!;
  let unstated = 0;
  const hits = entries.filter((entry) => {
    if (!matchesSearch(entry, query)) return false;
    if (pitch !== 'any' && (entry.pitchMm === null || entry.pitchMm < range.from || entry.pitchMm >= range.below)) {
      return false;
    }
    if (use === 'any') return true;
    if (entry.use === '') {
      unstated++;
      return false;
    }
    return entry.use.split(', ').includes(use);
  });
  return { hits, unstated };
}

export type SortKey = 'model' | 'pitch' | 'maxW';
export interface LibrarySort {
  key: SortKey;
  down: boolean;
}

/** A missing figure is last in either direction. */
export function sortEntries(entries: readonly PanelEntry[], sort: LibrarySort | null): PanelEntry[] {
  if (!sort) return [...entries];
  const figure = sort.key === 'pitch' ? 'pitchMm' : 'maxW';
  const way = sort.down ? -1 : 1;
  return entries.toSorted((a, b) => {
    if (sort.key === 'model') return way * a.model.localeCompare(b.model, 'en', { numeric: true });
    const x = a[figure];
    const y = b[figure];
    if (x === null || y === null) return x === y ? 0 : x === null ? 1 : -1;
    return way * (x - y);
  });
}
