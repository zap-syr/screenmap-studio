// "Fix" and "Route the rest": chains made for the user, next to the ones that stay. Pure.
// Both work on a plan with fixed ports and numbers and never change a chain they are not asked to cut.
import type { CablingMode, CablingSetup, DataChain, PanelKey, PortRef, PowerChain, RouteSettings } from '../../types/cabling';
import type { PortCapacity } from './controllers';
import { fitsPort, getChainLoad, resolveDataCabling, type DataScreen, type UnitResult } from './data';
import { getNeighbor } from './edit';
import { addToExtent, getExtent, toCell, type ScreenGrid } from './grid';
import { fromUnit, getNextCircuit } from './next';
import { resolveProjectPower, type PowerScreen } from './power';
import { autoRoute, cutPath, getRouteLines, type Fits } from './route';
import { formatCircuit, formatPort, formatRouted, formatSplit } from './text';

/** What a unit still takes, as `DataCabling.units` says it. */
export type UnitRoom = Pick<UnitResult, 'unit' | 'freePorts' | 'px' | 'totalPx'>;

export type FixProblem = 'no-port' | 'panel-too-large';

/** `problem` null with no chains: there was nothing to cut. */
export type Fixed<C> = { chains: C[]; problem: null } | { chains: null; problem: FixProblem | null };

type Room = { unit: number; freePorts: number[]; px: number; totalPx: number | null; before: number };

const openRooms = (units: readonly UnitRoom[]): Room[] =>
  units.map(({ unit, freePorts, px, totalPx }) => ({ unit, freePorts: [...freePorts], px, totalPx, before: px }));

/** The next free port from a unit on, after the port `after` there first, and only where the pixels fit. */
function takePort(rooms: Room[], unit: number, after: number, px: number): PortRef | null {
  for (const room of fromUnit(rooms, unit)) {
    // A unit that was above its total already may not grow
    if (room.totalPx !== null && room.px + px > Math.max(room.totalPx, room.before)) continue;
    const port = (room.unit === unit ? room.freePorts.find((free) => free > after) : undefined) ?? room.freePorts[0];
    if (port === undefined) continue;
    room.freePorts = room.freePorts.filter((free) => free !== port);
    room.px += px;
    return { unit: room.unit, port };
  }
  return null;
}

/**
 * What a new or cut chain may carry: a port, and never more than a unit takes in all (the single port of a T1
 * counts more). A longer piece would fit no unit, however many are added.
 */
const capToUnit = (capacity: PortCapacity): PortCapacity =>
  capacity.totalPx !== null && capacity.totalPx < capacity.portPx ? { ...capacity, portPx: capacity.totalPx } : capacity;

/**
 * Cuts the chains of `indices` that are above the limit of a port: each keeps its first panels up to the limit
 * and its port, the rest of its path becomes new chains, as many as needed, on the next free ports. All or
 * nothing: without a port for every new chain nothing changes.
 */
export function fixDataChains(
  chains: readonly DataChain[],
  indices: readonly number[],
  screen: Pick<DataScreen, 'panelResX' | 'panelResY'>,
  capacity: PortCapacity,
  units: readonly UnitRoom[],
): Fixed<DataChain> {
  const rooms = openRooms(units);
  const cap = capToUnit(capacity);
  const fits: Fits = (extent) => fitsPort(extent, screen, cap);
  const pixels = (panels: readonly PanelKey[]) => getChainLoad(panels, screen, capacity).px;
  const result = [...chains];
  let done = false;
  for (const index of indices) {
    const chain = chains[index];
    if (!chain || getChainLoad(chain.panels, screen, capacity).level !== 'over') continue;
    const pieces = cutPath(chain.panels, fits);
    if (pieces.some((piece) => !fits(getExtent(piece)))) return { chains: null, problem: 'panel-too-large' };
    const { port } = chain;
    const own = port && rooms.find((room) => room.unit === port.unit);
    if (!port || !own) return { chains: null, problem: 'no-port' };
    const [kept, ...rest] = pieces;
    own.px += pixels(kept!) - pixels(chain.panels);
    result[index] = { ...chain, panels: kept! };
    for (const panels of rest) {
      const next = takePort(rooms, port.unit, port.port, pixels(panels));
      if (!next) return { chains: null, problem: 'no-port' };
      result.push({ panels, port: next });
    }
    done = true;
  }
  return done ? { chains: result, problem: null } : { chains: null, problem: null };
}

/** The same for circuits of at most `limit` panels: the new ones take the lowest free numbers. */
export function fixPowerChains(
  chains: readonly PowerChain[],
  indices: readonly number[],
  limit: number,
): Fixed<PowerChain> {
  const result = [...chains];
  let done = false;
  for (const index of indices) {
    const chain = chains[index];
    if (!chain || chain.panels.length <= limit) continue;
    if (limit < 1) return { chains: null, problem: 'panel-too-large' };
    const [kept, ...rest] = cutPath(chain.panels, (extent) => extent.count <= limit);
    result[index] = { ...chain, panels: kept! };
    // The phase stays open, so that it takes the least loaded one
    for (const panels of rest) result.push({ panels, circuit: getNextCircuit(result, null), phase: null });
    done = true;
  }
  return done ? { chains: result, problem: null } : { chains: null, problem: null };
}

export interface Rested<C> {
  chains: C[];
  added: number; // New chains, at the end
  left: number;  // Panels that found no port
}

/** The screen without the panels that a chain already holds: what is left to route. */
const freeGrid = (screen: ScreenGrid, chains: readonly { panels: readonly PanelKey[] }[]): ScreenGrid => ({
  cols: screen.cols,
  rows: screen.rows,
  removedPanels: [...screen.removedPanels, ...chains.flatMap((chain) => chain.panels)],
});

/**
 * Whether the chain takes no further panel: none beside its end fits, or, where it has no present neighbor, not
 * even one inside its rectangle.
 */
export function isChainFull(panels: readonly PanelKey[], screen: ScreenGrid, fits: Fits): boolean {
  const extent = getExtent(panels);
  const end = panels[panels.length - 1];
  if (end === undefined) return false;
  const beside = (['up', 'down', 'left', 'right'] as const)
    .map((direction) => getNeighbor(end, direction, screen))
    .filter((key) => key !== null && !panels.includes(key));
  return beside.length > 0
    ? beside.every((key) => !fits(addToExtent(extent, toCell(key!))))
    : !fits({ ...extent, count: extent.count + 1 });
}

/** Where a chain begins by the routing settings: the panel that Enter offers next. Null without a free one. */
export function getFirstFree(
  screen: ScreenGrid,
  chains: readonly { panels: readonly PanelKey[] }[],
  settings: RouteSettings,
): PanelKey | null {
  return getRouteLines(freeGrid(screen, chains), settings)[0]?.[0] ?? null;
}

/**
 * Routes the free panels by the settings, as new chains on the next free ports. What finds no port stays
 * free. Null when one panel is more than a port carries.
 */
export function routeRestData(
  chains: readonly DataChain[],
  screen: ScreenGrid & Pick<DataScreen, 'panelResX' | 'panelResY'>,
  settings: RouteSettings,
  capacity: PortCapacity,
  units: readonly UnitRoom[],
  startUnit: number | null,
): Rested<DataChain> | null {
  const rooms = openRooms(units);
  const cap = capToUnit(capacity);
  const paths = autoRoute(freeGrid(screen, chains), settings, (extent) => fitsPort(extent, screen, cap));
  if (!paths) return null;
  const result = [...chains];
  let left = 0;
  for (const panels of paths) {
    const last = result.findLast((chain) => chain.port)?.port;
    const port = takePort(rooms, last?.unit ?? startUnit ?? 1, 0, getChainLoad(panels, screen, capacity).px);
    if (port) result.push({ panels, port });
    else left += panels.length;
  }
  return { chains: result, added: result.length - chains.length, left };
}

export function routeRestPower(
  chains: readonly PowerChain[],
  screen: ScreenGrid,
  settings: RouteSettings,
  limit: number,
): Rested<PowerChain> | null {
  const paths = autoRoute(freeGrid(screen, chains), settings, (extent) => extent.count <= limit);
  if (!paths) return null;
  const result = [...chains];
  for (const panels of paths) result.push({ panels, circuit: getNextCircuit(result, null), phase: null });
  return { chains: result, added: paths.length, left: 0 };
}

/**
 * What the Undo toast says after "Fix" (`indices`: the chains that were cut) or "Route the rest" (none). New
 * chains follow the former ones, so they are told apart by their place.
 */
export function describeCablingEdit(
  screens: readonly (DataScreen & PowerScreen)[],
  before: CablingSetup,
  after: CablingSetup,
  { mode, id, indices }: { mode: CablingMode; id: string; indices?: readonly number[] },
): string {
  const named = (cabling: CablingSetup) => {
    if (mode === 'power') {
      const found = resolveProjectPower(screens, cabling).screens.find((screen) => screen.id === id);
      return (found?.chains ?? []).map((c) => ({ name: formatCircuit(c.circuit), panels: c.panels.length }));
    }
    const data = resolveDataCabling(screens, cabling);
    const found = data.screens.find((screen) => screen.id === id);
    return (found?.chains ?? []).map((c, i) => ({
      name: c.port ? formatPort('P', c.port.port, c.port.unit, data.units.length) : `#${i + 1}`,
      panels: c.panels.length,
    }));
  };
  const chains = named(after);
  const added = chains.slice(named(before).length);
  const moved = added.reduce((sum, chain) => sum + chain.panels, 0);
  const what = mode === 'data' ? 'port' : 'circuit';
  return indices
    ? formatSplit(what, indices.map((index) => chains[index]!.name), moved, added.map((chain) => chain.name))
    : formatRouted(what, moved, added.length);
}
