// What the Cabling view remembers that is not part of the project: its modes, the closed sections and the picked
// chain of every screen. The app keeps one object, so that it survives a switch of the view.
import type { CablingMode, PortRef } from '../../types/cabling';

export type StageSide = 'front' | 'rear';
export type SectionId = 'controller' | 'routing' | 'ports' | 'panel' | 'supply' | 'circuits';

export interface CablingUi {
  mode: CablingMode;
  side: StageSide;
  collapsed: Readonly<Record<SectionId, boolean>>;
  closedUnits: readonly number[];
  /** Index of the picked chain, by `getPickKey`. */
  picked: Readonly<Record<string, number>>;
  /** Screens checked in the list, for the export. */
  checked: readonly string[];
  /** What was picked for the next chain of a screen, by `getPickKey`. */
  next: Readonly<Record<string, NextPick>>;
}

/** The port, or the circuit number and phase, chosen by hand for the next chain. */
export interface NextPick {
  port?: PortRef;
  circuit?: number;
  phase?: 0 | 1 | 2;
}

export function createCablingUi(): CablingUi {
  return {
    mode: 'data',
    side: 'front',
    collapsed: { controller: true, routing: true, ports: false, panel: true, supply: true, circuits: false },
    closedUnits: [],
    picked: {},
    checked: [],
    next: {},
  };
}

const getPickKey = (mode: CablingMode, screenId: string) => `${mode}|${screenId}`;

export const getNextPick = (ui: CablingUi, screenId: string): NextPick =>
  ui.next[getPickKey(ui.mode, screenId)] ?? {};

/** Changes a part of the pick; a key set to undefined goes back to automatic. */
export function setNextPick(ui: CablingUi, screenId: string, patch: NextPick): CablingUi {
  const key = getPickKey(ui.mode, screenId);
  return { ...ui, next: { ...ui.next, [key]: { ...ui.next[key], ...patch } } };
}

/** The picked chain of a screen, null when there is none or it is gone. */
export function getPicked(ui: CablingUi, screenId: string, chains: number): number | null {
  const index = ui.picked[getPickKey(ui.mode, screenId)];
  return index !== undefined && index >= 0 && index < chains ? index : null;
}

export function setPicked(ui: CablingUi, screenId: string, index: number | null): CablingUi {
  const picked = { ...ui.picked };
  const key = getPickKey(ui.mode, screenId);
  if (index === null) delete picked[key];
  else picked[key] = index;
  return { ...ui, picked };
}
