/**
 * The PNG of a cabling plan as one landscape sheet (pure): the frame, title, figures, tables and notes of the PDF
 * pages around the drawing of the whole screen, so that both cannot drift apart. The sheet never splits: a list
 * it cannot hold gives way to a line that names the PDF, and nothing that has to be read is left out.
 */
import { MAX_IMBALANCE } from '../../lib/cabling/checks';
import type { StageScene } from '../../lib/cabling/draw';
import { getCablingPngScene } from '../../lib/cabling/exportCabling';
import type { StageLayout } from '../../lib/cabling/layout';
import { getDrawingMarks, type PrintSection } from '../../lib/cabling/print';
import { getScreenCablingState } from '../../lib/cabling/screenState';
import { formatImbalance, formatPanelAssumptions, getUnitLetter } from '../../lib/cabling/text';
import type { StageSide } from '../../lib/cabling/ui';
import { formatCount } from '../../lib/names';
import { formatDecimal } from '../../lib/projectionLayout';
import { getScreenMetrics } from '../../lib/screenLabels';
import type { Units } from '../../lib/units';
import type { CablingMode, CablingSetup } from '../../types/cabling';
import type { PatternConfig } from '../../types/pattern';
import type { PdfProjectMetadata } from '../../types/pdf';
import {
  alertNotes, cutNames, dataNotes, dataStats, dataTable, looseList, noticeBox, powerNotes, powerStats, powerTable,
  wrapNotes, type Alert, type CablingPagePlan,
} from './cabling';
import { buildFrame, type FrameLogo } from './frame';
import { checkMark, markItems, markWidth, noteItems, statItems, titleItems, type Note } from './parts';
import { AREA, COLORS, contain, textItem, type Box, type Measure, type PageItem } from './sheet';
import { tableItems } from './table';

/** The key of the drawing among the images of the sheet. */
export const DRAWING_KEY = 'drawing';
export const LOGO_KEY = 'logo';
/** A longer list is left to the PDF. */
export const MAX_LIST_ROWS = 44;
export const FULL_LIST_TEXT = 'Full list: Export PDF';

const TOP = AREA.y + 64;
const BOTTOM = AREA.y + AREA.h;
const GAP = 10;
const BESIDE_GAP = 16;
const LINE = 11.5;
const LEGEND_H = 16;
const ROW_MAX = 14.4;
const ROW_MIN = 11;
/** A drawing this much wider than high takes the full width, with the list under it. */
const WIDE = 2.5;
/** The list under a wide drawing: two tables with all columns, or more short ones when the height is scarce. */
const HALF_W = 378;
const UNDER_COLUMNS = 4;
/** The drawing keeps at least this height, whatever there is to say. */
const MIN_DRAWING_H = 170;
/** A small screen is not blown up further than this: points for each pixel of the drawing. */
const MAX_GROW = 1.2;
/** The columns of a list beside the drawing, which shows the rest. The last one holds "1545% OVER" whole. */
const NARROW = {
  data: { columns: [0, 1, 2, 4], widths: [46, 46, 40, 62] },
  power: { columns: [0, 1, 2, 5, 6], widths: [40, 36, 36, 34, 62] },
} as const;

export interface CablingSheetPlan {
  page: CablingPagePlan;
  section: PrintSection;
  side: StageSide;
  drawing: { scene: StageScene; layout: StageLayout; scale: number };
}

/** The whole screen as one drawing, seen as the stage shows it. */
export function planCablingSheet(
  screens: readonly PatternConfig[],
  cabling: CablingSetup,
  screen: PatternConfig,
  mode: CablingMode,
  side: StageSide,
  unitSystem: Units,
): CablingSheetPlan {
  const state = getScreenCablingState(screens, cabling, screen, mode);
  const drawing = getCablingPngScene(state, side, unitSystem);
  const section: PrintSection = {
    unit: null,
    chains: state.chains.map((_, i) => i),
    brief: false,
    bare: false,
    inline: true,
    windows: [],
    // Only the pages size their drawings by these
    cell: { width: 0, height: 0 },
    ends: 0,
  };
  return { page: { state, cabling, mode, unitSystem, layout: drawing.layout, sections: [] }, section, side, drawing };
}

/** The figures under the title. Those that rest on an unconfirmed value carry a star. */
function stats({ page, section }: CablingSheetPlan): [string, string][] {
  const { state, cabling, mode, unitSystem } = page;
  if (mode === 'data') {
    const { units } = state.data.result;
    const own = [...new Set(state.dataResult.chains.flatMap((chain) => (chain.port ? [chain.port.unit] : [])))].sort();
    const loads = own.flatMap((unit) => {
      const percent = units[unit - 1]?.percent;
      return percent == null ? [] : [{ unit, percent }];
    });
    const text = loads
      .map(({ unit, percent }) => `${units.length > 1 ? `${getUnitLetter(unit)} ` : ''}${percent}%`)
      .join(', ');
    return [...dataStats(page, section), ...(text ? [['Unit load', text] as [string, string]] : [])];
  }
  const { limit, chains } = state.powerResult;
  const unverified = new Set(limit?.unverified ?? []);
  const starred = new Set([
    ...(unverified.has('panel-source') ? ['Max power', 'Average power', 'Apparent power', 'Weight of panels'] : []),
    ...(unverified.has('power-factor-default') ? ['Apparent power'] : []),
  ]);
  const figures = powerStats(page).filter(([label]) => label !== 'Heat at max');
  const { supply } = cabling;
  const extra: [string, string][] = [
    ['Circuits', `${chains.length} on ${formatDecimal(supply.voltage)} V, ${formatDecimal(supply.breakerA)} A`],
    ['Size', getScreenMetrics(state.screen, unitSystem)[1]!],
  ];
  const weight = figures.findIndex(([label]) => label === 'Weight of panels');
  figures.splice(weight < 0 ? figures.length : weight, 0, ...extra);
  return figures.map(([label, value]) => [label, starred.has(label) && value !== '-' ? `${value} *` : value]);
}

/** Errors, loose panels and warnings, and the lines about cables, panel and what is not confirmed. */
function texts(plan: CablingSheetPlan, hiddenLengths: boolean): { alerts: Alert[]; notes: Note[] } {
  const { page, section } = plan;
  const { state, cabling, mode, unitSystem } = page;
  const said = mode === 'data' ? dataNotes(page, section) : powerNotes(page, section);
  const find = (lead: string) => said.find((note) => note.lead === lead);
  const warnings = said.filter((note) => note.lead === 'Warning:');
  const { project, projectFindings } = state.power;
  if (mode === 'power' && projectFindings.length > 0 && project.phases) {
    warnings.push({ text: `Phase load of the project: ${formatImbalance(project.phases.imbalance, MAX_IMBALANCE)}.` });
  }
  const alerts = alertNotes(
    state.messages, state.unconnected.length > 0 ? looseList(state.unconnected) : null, warnings,
  );

  const cables = find('Cables:');
  const unverified = find('Not confirmed:');
  const { supply } = cabling;
  const notes: Note[] = [];
  if (cables) {
    const feed =
      `Supply: ${supply.phases === 3 ? '3 x ' : ''}${formatDecimal(supply.voltage)} V, ` +
      `${formatDecimal(supply.breakerA)} A breaker, ${formatDecimal(supply.loadPercent)}% load.`;
    notes.push(mode === 'power' ? { ...cables, text: `${cables.text} ${feed}` } : cables);
  }
  if (mode === 'power') {
    notes.push({ lead: 'Panel:', text: formatPanelAssumptions(state.own.panelPower, unitSystem) });
  }
  if (unverified) {
    const starred = mode === 'power' && stats(plan).some(([, value]) => value.endsWith(' *'));
    notes.push(starred ? { ...unverified, lead: '* Not confirmed:' } : unverified);
  }
  if (hiddenLengths) notes.push({ text: 'Some jumper lengths have no room on the drawing.' });
  return { alerts, notes };
}

/**
 * The lines of the alerts in at most `room` lines. Only errors give way: the panels that nothing feeds and the
 * warnings keep their lines, and the errors that are left out are counted.
 */
export function fitSheetAlerts(measure: Measure, alerts: readonly Alert[], room: number): Note[] {
  const all = wrapNotes(measure, alerts);
  if (all.length <= room) return all;
  const short = alerts.map((alert) => cutNames(measure, alert));
  const errors = short.filter((alert) => alert.kind === 'errors');
  const rest = wrapNotes(measure, short.filter((alert) => alert.kind !== 'errors'));
  const cut = wrapNotes(measure, errors);
  if (cut.length + rest.length <= room) return [...cut, ...rest];

  const shown: Note[] = [];
  let said = 0;
  for (const alert of errors) {
    const lines = wrapNotes(measure, [alert]);
    // One line stays for the count of the others
    if (shown.length + lines.length > room - rest.length - 1) break;
    shown.push(...lines);
    said++;
  }
  const hidden = errors.slice(said).reduce((n, alert) => n + alert.count, 0);
  const more = formatCount(hidden, said > 0 ? 'more error' : 'error');
  return [...shown, ...(hidden > 0 ? [{ text: `${more}: Export PDF`, bold: true }] : []), ...rest];
}

/** What the marks of the drawing mean, as signs. */
function legendItems(measure: Measure, y: number, plan: CablingSheetPlan): PageItem[] {
  const { page } = plan;
  const data = page.mode === 'data';
  const what = data ? 'port' : 'circuit';
  const backup = page.state.chains.some((chain) => chain.endLabel !== null);
  const items: PageItem[] = [];
  let x = AREA.x;
  const sign = (width: number, draw: (at: number) => PageItem[], label: string) => {
    items.push(...draw(x), ...textItem(measure, x + width + 4, y + 3, label, 9));
    x += width + 4 + measure(label, 9, false) + 18;
  };
  const svg = (at: number, body: string): PageItem => ({
    kind: 'svg',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10" width="10" height="10">${body}</svg>`,
    box: { x: at, y: y - 5, w: 9, h: 9 },
  });
  const fill = `fill="${COLORS.text}"`;
  sign(9, (at) => [svg(at, `<circle cx="5" cy="5" r="5" ${fill}/>`)],
    data ? 'first panel, from the main port' : 'first panel, mains lead in');
  sign(9, (at) => [svg(at, `<path d="M0 0h10v10h-10z" ${fill}/>`)],
    backup ? 'last panel, to the backup port' : 'last panel');
  const line = (from: number, to: number): PageItem =>
    ({ kind: 'line', x1: from, y1: y, x2: to, y2: y, width: 2, color: COLORS.text });
  sign(18, (at) => [line(at, at + 18)], `odd ${what}`);
  if (page.state.chains.length > 1) {
    sign(18, (at) => [line(at, at + 4), line(at + 7, at + 11), line(at + 14, at + 18)], `even ${what}`);
  }
  sign(9, (at) => [svg(at, `<path d="M5 0l5 10H0z" ${fill}/>`)], 'direction');
  if (getDrawingMarks(plan.drawing.scene, plan.drawing.layout).gaps) {
    sign(18, (at) => [0, 1, 2, 3].map((i) => line(at + i * 5, at + i * 5 + 2)), 'passes panels by');
  }
  items.push(...textItem(measure, x, y + 3, '1,1 = row,column as on the test pattern', 9, {
    max: AREA.x + AREA.w - x, min: 7,
  }));
  return items;
}

interface Listing {
  items: PageItem[];
  /** Where the drawing goes. */
  box: Box;
  /** The list has no room on a sheet. */
  dropped: boolean;
}

/** The list beside or under the drawing, between `TOP` and `bottom`. */
function placeList(measure: Measure, plan: CablingSheetPlan, aspect: number, bottom: number): Listing {
  const { page, section } = plan;
  const table = page.mode === 'data' ? dataTable(page, section) : powerTable(page, section);
  const height = bottom - TOP;
  const whole = { x: AREA.x, y: TOP, w: AREA.w, h: height };
  const count = table.rows.length;
  if (count === 0) return { items: [], box: whole, dropped: false };
  const dropped = { items: [], box: whole, dropped: true };
  if (count > MAX_LIST_ROWS) return dropped;

  const rowHeight = (rows: number, room: number) => Math.min(ROW_MAX, room / (rows + 1));
  const column = (
    x: number, y: number, from: number, to: number, widths: readonly number[], rowH: number,
    columns?: readonly number[],
  ) => {
    const pick = (row: readonly string[]) => (columns ? columns.map((c) => row[c]!) : [...row]);
    return tableItems(
      measure, x, y, widths, pick(table.head), table.rows.slice(from, to).map(pick), undefined,
      table.styles.slice(from, to), rowH,
    );
  };

  const narrow = NARROW[page.mode];
  const tableW = narrow.widths.reduce<number>((a, b) => a + b, 0);
  if (aspect > WIDE) {
    const drawing = Math.min(AREA.w / aspect, height);
    const under = (rows: number, rowH: number, items: (y: number) => PageItem[]): Listing => {
      const listH = (rows + 1) * rowH;
      return { items: items(bottom - listH), box: { ...whole, h: height - listH - GAP }, dropped: false };
    };
    // Two tables with all columns, where the drawing keeps its full size
    const half = Math.ceil(count / 2);
    const full = rowHeight(half, height - drawing - GAP);
    if (full >= ROW_MIN) {
      return under(half, full, (y) => [
        ...column(AREA.x, y, 0, half, table.widths, full),
        ...(count > half ? column(AREA.x + AREA.w - HALF_W, y, half, count, table.widths, full) : []),
      ]);
    }
    // Else short tables side by side, which cost the drawing the least height
    const each = Math.ceil(count / UNDER_COLUMNS);
    const widths = narrow.widths.map((w) => (w * (AREA.w - (UNDER_COLUMNS - 1) * GAP)) / UNDER_COLUMNS / tableW);
    const step = (AREA.w + GAP) / UNDER_COLUMNS;
    if (height - (each + 1) * ROW_MIN - GAP < drawing / 2) return dropped;
    return under(each, ROW_MIN, (y) => Array.from({ length: Math.ceil(count / each) }, (_, i) => column(
      AREA.x + i * step, y, i * each, Math.min(count, (i + 1) * each), widths, ROW_MIN, narrow.columns,
    )).flat());
  }

  const fullW = table.widths.reduce((a, b) => a + b, 0);
  const tall = height * aspect;
  const single = rowHeight(count, height);
  // A tall screen leaves room for all columns beside it
  if (single >= ROW_MIN && tall + BESIDE_GAP + fullW <= AREA.w) {
    const x = AREA.x + tall + BESIDE_GAP;
    const grow = (AREA.x + AREA.w - x) / fullW;
    return {
      items: column(x, TOP, 0, count, table.widths.map((w) => w * grow), single),
      box: { ...whole, w: tall },
      dropped: false,
    };
  }

  const columns = single >= ROW_MIN ? 1 : 2;
  const perColumn = Math.ceil(count / columns);
  const rowH = rowHeight(perColumn, height);
  if (rowH < ROW_MIN) return dropped;
  const total = columns * tableW + (columns - 1) * GAP;
  const x = AREA.x + AREA.w - total;
  return {
    items: Array.from({ length: columns }, (_, i) => column(
      x + i * (tableW + GAP), TOP, i * perColumn, Math.min(count, (i + 1) * perColumn), narrow.widths, rowH,
      narrow.columns,
    )).flat(),
    box: { ...whole, w: AREA.w - total - BESIDE_GAP },
    dropped: false,
  };
}

export interface SheetImages {
  /** Of the drawing in pixels of the stage, and what it had no room for. */
  drawing: { width: number; height: number; hiddenLengths: boolean };
  logo: FrameLogo | null;
}

/** Everything on the sheet, in points of an A4 landscape page. */
export function buildCablingSheet(
  measure: Measure,
  plan: CablingSheetPlan,
  meta: PdfProjectMetadata,
  { drawing, logo }: SheetImages,
): PageItem[] {
  const { page, side } = plan;
  const { state, mode } = page;
  const kind = mode === 'data' ? 'Data cabling' : 'Power cabling';
  const notice = mode === 'power' ? noticeBox(measure, true) : { items: [], height: 0 };
  const floor = BOTTOM - (notice.height > 0 ? notice.height + GAP : 0);

  const { alerts, notes } = texts(plan, drawing.hiddenLengths);
  const aspect = drawing.width / drawing.height;
  // Room for the list line, should the list not fit
  const noteLines = wrapNotes(measure, [...notes, { text: FULL_LIST_TEXT }]);
  const maxAlerts = Math.max(
    2, Math.floor((floor - TOP - MIN_DRAWING_H - LEGEND_H - GAP) / LINE) - noteLines.length,
  );
  const alertLines = fitSheetAlerts(measure, alerts, maxAlerts);
  const bottomOf = (lines: number) => floor - LEGEND_H - lines * LINE - GAP;
  let lines = [...alertLines, ...wrapNotes(measure, notes)];
  let list = placeList(measure, plan, aspect, bottomOf(lines.length));
  if (list.dropped) {
    lines = [...alertLines, ...wrapNotes(measure, [...notes, { text: FULL_LIST_TEXT, bold: true }])];
    list = placeList(measure, plan, aspect, bottomOf(lines.length));
  }

  const fitted = contain(list.box, aspect);
  const grow = Math.min(1, (drawing.width * MAX_GROW) / fitted.w);
  const box = {
    x: fitted.x + (fitted.w * (1 - grow)) / 2,
    y: fitted.y + (fitted.h * (1 - grow)) / 2,
    w: fitted.w * grow,
    h: fitted.h * grow,
  };

  const view = side === 'rear' ? 'REAR VIEW' : 'FRONT VIEW';
  const seen = side === 'rear' ? 'seen from behind the screen' : 'seen by the audience';
  const errors = alerts.reduce((n, a) => n + (a.lead === 'Error:' ? a.count : 0), 0);
  const warnings = alerts.reduce((n, a) => n + (a.lead === 'Warning:' ? a.count : 0), 0);
  const mark = checkMark(errors, warnings);
  const viewW = markWidth(measure, view);
  const seenRight = AREA.x + AREA.w - viewW - 10 - (mark ? markWidth(measure, mark.text) + 8 : 0);
  const reserved = AREA.x + AREA.w - seenRight + measure(seen, 9, false);
  const name = state.screen.screenName || 'Untitled';

  return [
    ...buildFrame(measure, meta, logo, kind, null, 0),
    ...titleItems(measure, name, kind, reserved, true),
    ...textItem(measure, seenRight, AREA.y + 16, seen, 9, { color: COLORS.muted, align: 'right' }),
    ...markItems(measure, view),
    ...(mark ? markItems(measure, mark.text, mark.color, AREA.x + AREA.w - viewW - 8) : []),
    ...statItems(measure, stats(plan)),
    { kind: 'image', key: DRAWING_KEY, box },
    ...list.items,
    ...legendItems(measure, bottomOf(lines.length) + GAP + 6, plan),
    ...noteItems(measure, floor - lines.length * LINE, lines, LINE),
    ...notice.items,
  ];
}

