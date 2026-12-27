// Text of the data files to panels. Pure and without imports, so that a script can check the data with it.
// "## name" starts a manufacturer, "# name" a series, every other line is a panel of COLUMNS cells.
// A cell "^" repeats the cell of the panel above.

export interface LibraryPanel {
  id: string;
  manufacturer: string;
  series: string;
  model: string;
  version: string; // What tells versions of one model apart
  pitchMm: number | null;
  widthMm: number | null;
  heightMm: number | null;
  resX: number | null;
  resY: number | null;
  weightKg: number | null;
  maxW: number | null;
  avgW: number | null;
  chain230: number | null; // Panels per circuit as the manufacturer states them
  chain120: number | null;
  connector: string;
  voltage: string;
  use: string; // "in", "out", "in, out" or '' where no document says
  ip: string;
  nits: string;
  hz: string;
  source: string;
  status: 'maker' | 'third-party'; // Whose site the document was read on
  note: string;
}

export const COLUMNS = 22;

const number = (cell: string): number | null => (cell === '' ? null : Number(cell));

export function parsePanels(text: string): LibraryPanel[] {
  const panels: LibraryPanel[] = [];
  let manufacturer = '';
  let series = '';
  let above: readonly string[] = [];
  for (const line of text.split('\n')) {
    if (line === '') continue;
    if (line.startsWith('## ')) {
      manufacturer = line.slice(3);
      above = [];
      continue;
    }
    if (line.startsWith('# ')) {
      series = line.slice(2);
      continue;
    }
    const cells = line.split('|').map((cell, i) => (cell === '^' ? (above[i] ?? '') : cell));
    if (cells.length !== COLUMNS) throw new Error(`panel library, ${cells.length} cells: ${line}`);
    above = cells;
    const [
      id, model, version, pitch, width, height, resX, resY, weight, max, avg, chain230, chain120, connector,
      voltage, use, ip, nits, hz, source, status, note,
    ] = cells as [
      string, string, string, string, string, string, string, string, string, string, string, string, string, string,
      string, string, string, string, string, string, string, string,
    ];
    panels.push({
      id,
      manufacturer,
      series,
      model,
      version,
      pitchMm: number(pitch),
      widthMm: number(width),
      heightMm: number(height),
      resX: number(resX),
      resY: number(resY),
      weightKg: number(weight),
      maxW: number(max),
      avgW: number(avg),
      chain230: number(chain230),
      chain120: number(chain120),
      connector,
      voltage,
      use,
      ip,
      nits,
      hz,
      source,
      status: status === 'M' ? 'third-party' : 'maker',
      note,
    });
  }
  return panels;
}
