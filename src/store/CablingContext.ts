import { createContext } from 'react';
import type { CablingSetup, PanelPowerPreset } from '../types/cabling';
import type { CablingAction } from './cablingReducer';
import type { ScreenPanel } from './projectReducer';

export interface CablingContextValue {
  cabling: CablingSetup;
  dispatch: (action: CablingAction) => void;
  /** A panel chosen for screens: its power figures and, with `panel`, its size too, as one step. */
  applyPanel: (ids: readonly string[], preset: PanelPowerPreset, panel?: ScreenPanel) => void;
}

export const CablingContext = createContext<CablingContextValue | null>(null);
