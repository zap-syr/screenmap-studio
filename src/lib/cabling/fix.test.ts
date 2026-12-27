import { describe, expect, it } from 'vitest';
import type { DataChain, PowerChain } from '../../types/cabling';
import { getCapacity } from './controllers';
import { createControllerSetup, createRouteSettings } from './defaults';
import { getChainLoad } from './data';
import {
  fixDataChains, fixPowerChains, getFirstFree, isChainFull, routeRestData, routeRestPower, type UnitRoom,
} from './fix';
import { columns, makeScreen } from './testScreens';

const SCREEN = makeScreen('S', 10, 6); // 192 x 192 px panels
const PANEL_PX = 192 * 192;

const capacity = (family: 'novastar-mx' | 'novastar-legacy' | 'brompton', portPanels: number) =>
  getCapacity(createControllerSetup({ family, portPx: portPanels * PANEL_PX, backup: false })).capacity!;
const MX = capacity('novastar-mx', 10);

const units = (...free: number[][]): UnitRoom[] =>
  free.map((freePorts, i) => ({ unit: i + 1, freePorts, px: 0, totalPx: null }));
const data = (panels: string[], port: number, unit = 1): DataChain => ({ panels, port: { unit, port } });
const power = (panels: string[], circuit: number, phase: number | null = 0): PowerChain => ({ panels, circuit, phase });
const portsOf = (chains: DataChain[]) => chains.map((c) => `${c.port!.unit}:${c.port!.port}`);

describe('where a chain stands and where the next begins', () => {
  const upTo = (panels: number) => (extent: { count: number }) => extent.count <= panels;

  it('is full when no panel beside its end fits', () => {
    const path = columns(6, [1]);
    expect(isChainFull(path, SCREEN, upTo(6))).toBe(true);
    expect(isChainFull(path, SCREEN, upTo(7))).toBe(false);
    expect(isChainFull([], SCREEN, upTo(0))).toBe(false);
  });

  it('offers the first free panel of the routing order', () => {
    const settings = createRouteSettings();
    expect(getFirstFree(SCREEN, [], settings)).toBe(columns(6, [1])[0]);
    expect(getFirstFree(SCREEN, [{ panels: columns(6, [1]) }], settings)).toBe(columns(6, [2])[0]);
    const all = Array.from({ length: 10 }, (_, i) => i + 1);
    expect(getFirstFree(SCREEN, [{ panels: columns(6, all) }], settings)).toBeNull();
  });
});

describe('fixing a data chain', () => {
  it('cuts exactly at the limit and puts the rest on the next free port', () => {
    const path = columns(6, [1, 2]);
    const other = data(columns(6, [3]), 3);
    const fixed = fixDataChains([data(path, 2), other], [0], SCREEN, MX, units([1, 4, 5]));
    expect(fixed.problem).toBeNull();
    expect(fixed.chains!.map((c) => c.panels)).toEqual([path.slice(0, 10), other.panels, path.slice(10)]);
    expect(portsOf(fixed.chains!)).toEqual(['1:2', '1:3', '1:4']);
    for (const chain of fixed.chains!) expect(getChainLoad(chain.panels, SCREEN, MX).level).not.toBe('over');
  });

  it('makes as many chains as needed, on the next unit when one is full', () => {
    const path = columns(6, [1, 2, 3, 4]);
    const fixed = fixDataChains([data(path, 1)], [0], SCREEN, MX, units([2], [1, 2]));
    expect(portsOf(fixed.chains!)).toEqual(['1:1', '1:2', '2:1']);
    expect(fixed.chains!.flatMap((c) => c.panels)).toEqual(path);
  });

  it('counts the rectangle of a piece where the controller does', () => {
    const legacy = capacity('novastar-legacy', 8);
    // An L shape: 7 panels whose rectangle holds 12
    const path = ['1,1', '2,1', '3,1', '4,1', '5,1', '6,1', '6,2'];
    const fixed = fixDataChains([data(path, 1)], [0], SCREEN, legacy, units([2, 3]));
    expect(fixed.chains!.map((c) => c.panels)).toEqual([path.slice(0, 6), ['6,2']]);
  });

  it('keeps to the panels per port of Brompton', () => {
    const brompton = getCapacity(createControllerSetup({ family: 'brompton', backup: true })).capacity!;
    const screen = makeScreen('S', 10, 6, { panelResX: 8, panelResY: 8 });
    const path = columns(6, [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
    const fixed = fixDataChains([data(path, 1)], [0], screen, brompton, units([3, 5]));
    expect(fixed.chains!.map((c) => c.panels.length)).toEqual([50, 10]);
  });

  it('fixes several chains at once or none', () => {
    const chains = [data(columns(6, [1, 2]), 1), data(columns(6, [3, 4]), 2)];
    expect(fixDataChains(chains, [0, 1], SCREEN, MX, units([3, 4])).chains).toHaveLength(4);
    expect(fixDataChains(chains, [0, 1], SCREEN, MX, units([3]))).toEqual({ chains: null, problem: 'no-port' });
  });

  it('takes no unit above its total of pixels', () => {
    const full: UnitRoom = { unit: 1, freePorts: [2], px: 12 * PANEL_PX, totalPx: 12 * PANEL_PX };
    const next: UnitRoom = { unit: 2, freePorts: [1], px: 11 * PANEL_PX, totalPx: 12 * PANEL_PX };
    // On its own unit nothing is added, the panels only move to another port
    const same = fixDataChains([data(columns(6, [1, 2]), 1)], [0], SCREEN, MX, [full, next]);
    expect(portsOf(same.chains!)).toEqual(['1:1', '1:2']);
    const other = fixDataChains([data(columns(6, [1, 2]), 1)], [0], SCREEN, MX, [{ ...full, freePorts: [] }, next]);
    expect(other).toEqual({ chains: null, problem: 'no-port' });
  });

  it('gives a reason instead of a result', () => {
    const tiny = capacity('novastar-mx', 0.5);
    expect(fixDataChains([data(['1,1'], 1)], [0], SCREEN, tiny, units([2]))).toEqual(
      { chains: null, problem: 'panel-too-large' },
    );
    expect(fixDataChains([{ panels: columns(6, [1, 2]), port: null }], [0], SCREEN, MX, units([2])).problem).toBe('no-port');
    // A chain within its limit is left alone
    expect(fixDataChains([data(columns(6, [1]), 1)], [0], SCREEN, MX, units([2]))).toEqual({ chains: null, problem: null });
  });
});

describe('fixing a circuit', () => {
  it('keeps number and phase and gives the rest the lowest free number with an open phase', () => {
    const path = columns(6, [1, 2]);
    const chains = [power(path, 1, 2), power(columns(6, [3]), 3)];
    const fixed = fixPowerChains(chains, [0], 9);
    expect(fixed.chains).toEqual([
      { panels: path.slice(0, 9), circuit: 1, phase: 2 }, chains[1], { panels: path.slice(9), circuit: 2, phase: null },
    ]);
  });

  it('splits into several circuits and several circuits at once', () => {
    const chains = [power(columns(6, [1, 2]), 1), power(columns(6, [3, 4]), 2)];
    const fixed = fixPowerChains(chains, [0, 1], 5).chains!;
    expect(fixed.map((c) => [c.circuit, c.panels.length])).toEqual([[1, 5], [2, 5], [3, 5], [4, 2], [5, 5], [6, 2]]);
  });

  it('has no result when one panel is too much', () => {
    expect(fixPowerChains([power(['1,1'], 1)], [0], 0)).toEqual({ chains: null, problem: 'panel-too-large' });
  });
});

describe('routing the rest', () => {
  const settings = createRouteSettings();

  it('routes only the free panels, on the next free ports', () => {
    const held = data(columns(6, [1, 2]), 1);
    const rest = routeRestData([held], SCREEN, settings, MX, units([2, 3, 4, 5, 6, 7, 8, 9]), null)!;
    expect(rest.chains[0]).toBe(held);
    expect(rest.left).toBe(0);
    expect(rest.added).toBe(8);
    const panels = rest.chains.flatMap((c) => c.panels);
    expect(new Set(panels).size).toBe(60);
    expect(panels).toHaveLength(60);
    expect(portsOf(rest.chains).slice(1, 4)).toEqual(['1:2', '1:3', '1:4']);
  });

  it('routes what fits and says how many panels are left', () => {
    const rest = routeRestData([], SCREEN, settings, MX, units([1, 2]), null)!;
    expect(rest.added).toBe(2);
    expect(rest.left).toBe(60 - rest.chains.flatMap((c) => c.panels).length);
    expect(rest.left).toBeGreaterThan(0);
  });

  it('starts on the start unit of the screen', () => {
    const rest = routeRestData([], SCREEN, settings, MX, units([1], [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]), 2)!;
    expect(portsOf(rest.chains)[0]).toBe('2:1');
  });

  it('leaves the holes and the fed panels of a circuit plan out', () => {
    const screen = makeScreen('S', 4, 3, { removedPanels: ['2,2'] });
    const held = power(['3,1', '2,1'], 2, 1);
    const rest = routeRestPower([held], screen, settings, 4)!;
    expect(rest.chains[0]).toBe(held);
    expect(rest.chains.slice(1).map((c) => c.circuit)).toEqual(rest.chains.slice(1).map((_, i) => (i === 0 ? 1 : i + 2)));
    expect(rest.chains.flatMap((c) => c.panels)).toHaveLength(11);
    for (const chain of rest.chains) expect(chain.panels.length).toBeLessThanOrEqual(4);
    expect(rest.chains.flatMap((c) => c.panels)).not.toContain('2,2');
  });

  it('has nothing to route when one panel is too much', () => {
    expect(routeRestPower([], SCREEN, settings, 0)).toBeNull();
    expect(routeRestData([], SCREEN, settings, capacity('novastar-mx', 0.5), units([1]), null)).toBeNull();
  });
});
