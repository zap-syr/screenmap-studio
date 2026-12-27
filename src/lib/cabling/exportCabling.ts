/**
 * PNG of the cabling plans: one landscape sheet per screen, of the mode and the side on show, with the drawing of
 * the whole screen, the list, the legend and the title block of the PDF.
 */
import type { CablingMode, CablingSetup } from '../../types/cabling';
import type { PatternConfig } from '../../types/pattern';
import type { PdfProjectMetadata } from '../../types/pdf';
import { releaseCanvas } from '../drawProjection';
import { canvasToPngBlob, downloadBatch, sanitizeFileNamePart, uniquePngNames } from '../exportPng';
import { getExportTargets } from '../exportTargets';
import { cutToBytes, formatCount } from '../names';
import type { Units } from '../units';
import { getFullWindow, getStageLayout } from './layout';
import { getLargestScale, getMinCell, getPrintScene } from './print';
import { drawCablingDrawing } from './printImage';
import { getScreenCablingState, type ScreenCablingState } from './screenState';
import type { StageSide } from './ui';

/** Longest side of the drawing: more than the sheet shows of it. */
const MAX_SIDE = 4000;
/** Panels of a picture are drawn at least this high, so that labels find their usual places. */
const PNG_CELL_HEIGHT = 24;
/** A small screen is drawn up to this size, so that it stays sharp where the sheet enlarges it. */
const FIT = { width: 900, height: 450 };

export interface CablingExportPlan {
  /** The picked screens that have chains in the mode on show. */
  targets: PatternConfig[];
  label: string;
  /** Why there is nothing to export. */
  reason?: string;
}

/** What the export button of the Cabling view saves: the checked screens, or the one on show. */
export function getCablingExportPlan(
  screens: readonly PatternConfig[],
  cabling: CablingSetup,
  mode: CablingMode,
  checked: readonly string[],
  activeId: string,
): CablingExportPlan {
  const checkedIds = new Set(checked);
  const picked = getExportTargets(
    screens,
    (s) => checkedIds.has(s.id),
    (s) => s.id === activeId,
  );
  const targets = picked.filter((s) => getScreenCablingState(screens, cabling, s, mode).chains.length > 0);
  const [first] = picked;
  const label =
    picked.length === 1 ? `Export ${first!.screenName || 'Untitled'} ${mode}`
    : `Export ${formatCount(targets.length || picked.length, 'screen')} ${mode}`;
  const nothing = picked.length === 1 ? `This screen has no ${mode} routing yet` : `No checked screen has ${mode} routing yet`;
  return { targets, label, reason: targets.length === 0 ? nothing : undefined };
}

// The same limit as for the names of output maps, so that the mode, the side and a suffix are never cut off
const SCREEN_NAME_BYTES = 160;

/** Cabling-{screen}-{data|power}-{front|rear}, one per screen, without collisions. */
export function cablingFileNames(screens: readonly PatternConfig[], mode: CablingMode, side: StageSide): string[] {
  return uniquePngNames(
    screens.map((s) =>
      ['Cabling', cutToBytes(sanitizeFileNamePart(s.screenName, 'screen'), SCREEN_NAME_BYTES), mode, side].join('-'),
    ),
  );
}

/** The drawing of the sheet: the whole screen in one piece, never split. */
export function getCablingPngScene(state: ScreenCablingState, side: StageSide, units: Units) {
  const layout = getStageLayout(state.screen, side === 'rear');
  const all = { chains: state.chains.map((_, i) => i), brief: false };
  const scene = getPrintScene(state, layout, all, getFullWindow(layout), units);
  // The panels are drawn large enough for all that the labels say
  const cell = getMinCell(state.chains, false);
  const scale = getLargestScale(layout.cellHeight, { ...cell, height: Math.max(cell.height, PNG_CELL_HEIGHT) });
  return { layout, scene, scale };
}

async function renderCablingBlob(
  screens: readonly PatternConfig[],
  cabling: CablingSetup,
  screen: PatternConfig,
  mode: CablingMode,
  side: StageSide,
  units: Units,
  meta: PdfProjectMetadata,
): Promise<Blob> {
  // Loaded with the first export, not with the app
  const [{ DRAWING_KEY, LOGO_KEY, buildCablingSheet, planCablingSheet }, sheet] = await Promise.all([
    import('../../services/pdfPages/cablingPng'),
    import('../../services/sheetCanvas'),
  ]);
  const plan = planCablingSheet(screens, cabling, screen, mode, side, units);
  await sheet.loadSheetFonts();
  // The progress of the export is painted before the drawing holds the thread
  await new Promise((resolve) => setTimeout(resolve, 0));
  const { layout, scene, scale } = plan.drawing;
  const fit = Math.min(FIT.width / layout.width, FIT.height / layout.height);
  const drawing = drawCablingDrawing(scene, layout, Math.max(scale, fit), MAX_SIDE);
  let canvas: HTMLCanvasElement | null = null;
  try {
    // A logo that cannot be read gives way to the one of the app
    const logo = meta.companyLogoUrl ? await sheet.loadImage(meta.companyLogoUrl).catch(() => null) : null;
    const aspect = logo ? logo.naturalWidth / logo.naturalHeight : 0;
    const usable = logo && Number.isFinite(aspect) && aspect > 0 ? logo : null;
    const items = buildCablingSheet(sheet.createSheetMeasure(), plan, meta, {
      drawing: { width: drawing.width, height: drawing.height, hiddenLengths: drawing.drawn.hiddenLengths },
      logo: usable ? { key: LOGO_KEY, aspect } : null,
    });
    const images = new Map<string, CanvasImageSource>([[DRAWING_KEY, drawing.canvas]]);
    if (usable) images.set(LOGO_KEY, usable);
    canvas = await sheet.drawSheet(items, images);
    return await canvasToPngBlob(canvas);
  } finally {
    releaseCanvas(drawing.canvas);
    if (canvas) releaseCanvas(canvas);
  }
}

/** One PNG per screen; a failing one does not stop the batch. False when the save dialog was cancelled. */
export function downloadCablingPng(
  screens: readonly PatternConfig[],
  cabling: CablingSetup,
  targets: readonly PatternConfig[],
  mode: CablingMode,
  side: StageSide,
  units: Units,
  meta: PdfProjectMetadata,
  onProgress?: (done: number, total: number) => void,
): Promise<boolean> {
  const names = cablingFileNames(targets, mode, side);
  return downloadBatch(
    targets.map((screen, i) => ({
      fileName: names[i]!,
      label: screen.screenName || 'Untitled',
      render: () => renderCablingBlob(screens, cabling, screen, mode, side, units, meta),
    })),
    onProgress,
  );
}
