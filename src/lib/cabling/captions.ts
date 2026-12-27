// Which captions stand under the stage, and which of them a screen can ever need. Pure.
import {
  BACKUP_PILLS_CAPTION, DATA_PILLS_CAPTION, EDGE_NUMBERS_CAPTION, GAPS_CAPTION, GAPS_ZOOM_CAPTION,
  POWER_PILLS_CAPTION, REAR_NUMBERS_CAPTION, UNIT_LINES_CAPTION, ZOOM_FOR_CIRCUITS_CAPTION, ZOOM_FOR_PORTS_CAPTION,
  type Caption,
} from './text';

export interface CaptionState {
  power: boolean;
  /** The chains have a box for a backup port. */
  backup: boolean;
  chains: boolean;
  hiddenLabels: boolean;
  /** A jumper passes panels without feeding them. */
  gaps: boolean;
  hiddenLengths: boolean;
  edgeNumbers: boolean;
  unitLines: boolean;
  rear: boolean;
}

export function getCaptions(state: CaptionState): Caption[] {
  const pills = state.power ? POWER_PILLS_CAPTION : state.backup ? BACKUP_PILLS_CAPTION : DATA_PILLS_CAPTION;
  const zoom = state.power ? ZOOM_FOR_CIRCUITS_CAPTION : ZOOM_FOR_PORTS_CAPTION;
  return [
    !state.chains
      ? null
      : state.hiddenLabels
        ? { full: `${pills.full} ${zoom.full}`, short: `${pills.short}, ${zoom.short}` }
        : pills,
    state.gaps ? (state.hiddenLengths ? GAPS_ZOOM_CAPTION : GAPS_CAPTION) : null,
    state.edgeNumbers ? EDGE_NUMBERS_CAPTION : null,
    state.unitLines ? UNIT_LINES_CAPTION : null,
    state.rear ? REAR_NUMBERS_CAPTION : null,
  ].filter((caption) => caption !== null);
}

/** What never changes with the mode, the side or the chains. */
export interface CaptionScreen {
  /** The project has several controller units. */
  units: boolean;
}

/** The longest captions a screen can have in each mode: a high stage keeps room for the taller of the two. */
export function getReservedCaptions({ units }: CaptionScreen): { lines: Caption[] }[] {
  // Any chain can get a jumper that passes panels by, so its line is always reserved
  const longest = { chains: true, hiddenLabels: true, gaps: true, hiddenLengths: false, edgeNumbers: true, rear: true };
  return [
    { lines: getCaptions({ ...longest, power: false, backup: true, unitLines: units }) },
    // Circuits are not fed by a unit of the controller
    { lines: getCaptions({ ...longest, power: true, backup: false, unitLines: false }) },
  ];
}
