// A panel chosen for screens: its size, whether a screen has another one, and what taking it does besides. Pure.
import type { CanvasProject } from '../../types/canvas';
import type { CablingSetup, PanelPower, PanelPowerPreset, PanelSize } from '../../types/cabling';
import type { PatternConfig } from '../../types/pattern';
import { matchPanelPreset } from './panelPresets';

/** Size and resolution of one panel, all four known. */
export type PanelDimensions = Pick<PatternConfig, 'physicalWidthMm' | 'physicalHeightMm' | 'panelResX' | 'panelResY'>;

type SizeFields = { [K in keyof PanelSize]?: PanelSize[K] | null };

/** Null unless the panel states width, height and both resolutions. */
export function fullPanelSize({ widthMm, heightMm, resX, resY }: SizeFields): PanelDimensions | null {
  return widthMm && heightMm && resX && resY
    ? { physicalWidthMm: widthMm, physicalHeightMm: heightMm, panelResX: resX, panelResY: resY }
    : null;
}

export const differsFromSize = (screen: PatternConfig, size: PanelDimensions): boolean =>
  (Object.keys(size) as (keyof PanelDimensions)[]).some((key) => screen[key] !== size[key]);

/**
 * The size of the panel a screen names, from the user's presets or the library (null while it is not loaded).
 * A preset with the very same figures wins over one that only has the name.
 */
export function knownPanelSize(
  panel: PanelPower,
  presets: readonly PanelPowerPreset[],
  library: readonly (SizeFields & { preset: PanelPowerPreset })[] | null,
): PanelDimensions | null {
  if (panel.preset === '') return null;
  const listed = [
    ...presets.map((preset) => ({ preset, size: fullPanelSize(preset.size ?? {}) })),
    ...(library ?? []).map((entry) => ({ preset: entry.preset, size: fullPanelSize(entry) })),
  ];
  const match = matchPanelPreset(panel, listed.map((e) => e.preset));
  const found = match
    ? listed.find((e) => e.preset === match)
    : listed.find((e) => e.preset.name === panel.preset);
  return found?.size ?? null;
}

interface PanelEffectsInput {
  screens: readonly PatternConfig[];
  size: PanelDimensions;
  cabling: CablingSetup;
  canvases: readonly CanvasProject[];
  /** Say the new panel size when the resolution of the one screen stays. */
  sayMm?: boolean;
}

/** What happens when the screens take this size, empty when all of them have it already. */
export function panelEffects({ screens, size, cabling, canvases, sayMm = false }: PanelEffectsInput): string[] {
  if (!screens.some((screen) => differsFromSize(screen, size))) return [];
  const { physicalWidthMm: widthMm, physicalHeightMm: heightMm, panelResX: resX, panelResY: resY } = size;
  const one = screens.length === 1 ? screens[0]! : null;
  const lines: string[] = [];
  if (!one) {
    lines.push(`${screens.length} screens take panels of ${widthMm} x ${heightMm} mm, ${resX} x ${resY} px.`);
  } else if (one.panelResX !== resX || one.panelResY !== resY) {
    const pixels = (x: number, y: number) => `${one.cols * x} x ${one.rows * y} px`;
    lines.push(`${one.screenName} becomes ${pixels(resX, resY)} (was ${pixels(one.panelResX, one.panelResY)}).`);
  } else if (sayMm) {
    lines.push(`${one.screenName} takes panels of ${widthMm} x ${heightMm} mm.`);
  }
  lines.push('Columns and rows stay.');

  const routings = screens.flatMap(({ id }) => {
    const own = cabling.screens[id];
    return [own?.data, own?.power].filter((routing) => !!routing);
  });
  if (routings.some((routing) => routing.edited)) lines.push('Chains drawn by hand stay as drawn: check their load.');
  else if (routings.length > 0) lines.push('The routing is computed again.');

  if (screens.some((screen) => screen.removedPanels.length > 0)) lines.push('Removed panels stay removed.');

  const ids = new Set(screens.map((screen) => screen.id));
  const onCanvases = canvases.filter((c) => c.items.some((item) => ids.has(item.patternId)));
  if (onCanvases.length > 0) {
    const where = onCanvases.length === 1 ? onCanvases[0]!.name : `${onCanvases.length} canvases`;
    lines.push(`On ${where} ${one ? 'it takes its new size where it stands' : 'they take their new sizes where they stand'}.`);
  }
  return lines;
}
