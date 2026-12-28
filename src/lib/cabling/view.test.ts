import { describe, expect, it } from 'vitest';
import type { PanelKey, PortRef } from '../../types/cabling';
import { checkData, checkPower } from './checks';
import { resolveDataCabling } from './data';
import {
  createControllerSetup, createDataRouting, createPowerRouting, createScreenCabling, createSupplySetup,
} from './defaults';
import { balanceProject, LINE_NAMES, resolvePower, type PowerResult } from './power';
import { CENTER, columns, MAIN, makeScreen, MX40, routed, RUBY } from './testScreens';
import { formatNearLimit, formatPortsChanged } from './text';
import {
  getDataMessages, getEmptyStage, getNextDataChain, getNextPowerChain, getPowerChains, getPowerMessages,
  getPowerMetrics, getStageHint, getStageNotices,
} from './view';

describe('the message of an empty stage', () => {
  it('asks for a chain whenever none is drawn, also on a screen that was routed before', () => {
    expect(getEmptyStage('data', { problem: null }, null, 0)?.lines).toEqual([
      'Use Auto route, or drag across panels to draw a chain.',
    ]);
    expect(getEmptyStage('power', null, { limit: null, problem: null }, 0)?.title).toBe('No circuits yet');
  });

  it('is gone once there is a chain', () => {
    expect(getEmptyStage('data', { problem: null }, null, 1)).toBeNull();
  });

  it('says how to wire by hand where the next chain is known', () => {
    const card = getEmptyStage('data', { problem: null }, null, 0, 'P1')!;
    expect(card.title).toBe('Wire this screen by hand');
    expect(card.lines[0]).toBe('Click a panel to start P1, arrow keys add the next one. Shift + arrow jumps over a gap.');
    expect(card.lines).toHaveLength(2);
  });
});

describe('the hint of the status bar', () => {
  const state = {
    drawing: false, note: null, offered: false, picked: null, manual: true, ready: true, next: 'P2',
    mode: 'data' as const,
  };
  const hint = (patch: Partial<Parameters<typeof getStageHint>[0]>) => getStageHint({ ...state, ...patch });

  it('follows the state of the stage', () => {
    expect(hint({})).toBe('Click a panel to start, or drag across panels.');
    expect(hint({ offered: true })).toBe('Arrows route. Enter keeps it, Esc drops it.');
    expect(hint({ manual: false })).toBe('Click or drag a panel to change it by hand.');
    expect(hint({ drawing: true, offered: true })).toBe('Release to keep. Drag back to take panels off.');
    expect(hint({ ready: false })).toBe('');
  });

  it('speaks of the picked chain', () => {
    const picked = { name: 'P1', over: false, full: false };
    expect(hint({ picked })).toBe('Arrows extend. Shift jumps. Enter: next port.');
    expect(hint({ picked, mode: 'power' })).toBe('Arrows extend. Shift jumps. Enter: next circuit.');
    expect(hint({ picked: { ...picked, full: true } })).toBe('P1 is full. Enter starts P2.');
    expect(hint({ picked: { ...picked, over: true, full: true } })).toBe('P1 is over. Arrow back removes a panel.');
  });
});

describe('the next chain', () => {
  const units = [{ unit: 1, freePorts: [1, 2], px: 0, totalPx: null }] as unknown as Parameters<
    typeof getNextDataChain
  >[0]['units'];

  it('is the first free port in its color, or the chosen circuit', () => {
    expect(getNextDataChain({ units }, { chains: [], startUnit: null }, null)).toMatchObject({
      label: 'P1', color: 0, port: { unit: 1, port: 1 },
    });
    expect(getNextPowerChain({ chains: [] }, {})).toMatchObject({ label: 'C1', circuit: 1, phase: null });
    expect(getNextPowerChain({ chains: [] }, { circuit: 7, phase: 2 })).toMatchObject({
      label: 'C7', color: 6, phase: 2,
    });
  });

  it('says that there is no port left', () => {
    const none = [{ unit: 1, freePorts: [], px: 0, totalPx: null }] as unknown as typeof units;
    expect(getNextDataChain({ units: none }, { chains: [], startUnit: null }, null)).toMatchObject({
      label: null, port: null,
    });
  });
});

describe('the power facts of the status bar', () => {
  const totals = { maxW: 17_640, avgW: 8_820 as number | null, weightKg: 680 as number | null };
  const metrics = (patch: Partial<typeof totals> = {}) =>
    getPowerMetrics({ totals: { ...totals, ...patch } as NonNullable<PowerResult['totals']> }, 'metric');

  it('writes max and average short, and says which is which in a tooltip', () => {
    expect(metrics()).toEqual([{ text: '17.6 / 8.8 kW', tooltip: 'Max power / average power' }, '680 kg']);
  });

  it('says what a single figure is', () => {
    expect(metrics({ avgW: null, weightKg: null })).toEqual(['17.6 kW max']);
  });
});

describe('the chips of the status bar', () => {
  it('count the red boxes of the sidebar, not the findings behind them', () => {
    const box = (id: string, tone: 'error' | 'warn') => ({ id, tone, text: id, actions: [] });
    const notices = getStageNotices([], [box('a', 'error'), box('b', 'warn'), box('c', 'error')]);
    expect(notices.map((n) => n.text)).toEqual(['2 errors']);
  });

  it('give one sum of the panels that nothing feeds, also with chains short of a port', () => {
    // 18 columns drawn by hand but the last two, with backup only 10 ports: 6 chains have none
    const chains = Array.from({ length: 16 }, (_, col) => ({
      panels: Array.from({ length: CENTER.rows }, (_, row) => `${row + 1},${col + 1}`),
      port: null,
    }));
    const setup = routed([CENTER], MX40);
    const own = setup.screens[CENTER.id]!;
    setup.screens[CENTER.id] = { ...own, data: { ...own.data!, edited: true, chains } };
    const cabling = resolveDataCabling([CENTER], setup);
    const messages = getDataMessages(CENTER, cabling, checkData(CENTER, cabling), true);
    // The sum is said once, by the chip; the message keeps to the ports
    expect(messages.map((m) => m.text).join(' ')).toContain('CENTER needs 16 ports, unit A gives 10 with backup.');
    expect(getStageNotices(checkData(CENTER, cabling), messages).map((n) => n.text)).toEqual([
      '1 error',
      '48 not connected',
    ]);
  });
});

describe('the names of circuits and lines', () => {
  const oneCircuit = (panels: number) =>
    createScreenCabling({
      panelPower: RUBY,
      power: createPowerRouting({
        edited: true,
        chains: [{ panels: Array.from({ length: panels }, (_, col) => `1,${col + 1}`), circuit: 1, phase: 0 }],
      }),
    });
  const on = (voltage: number, panels: number) => {
    const supply = createSupplySetup({ voltage });
    const cabling = oneCircuit(panels);
    const project = balanceProject([resolvePower(MAIN, cabling, supply)], supply);
    return { supply, cabling, result: project.screens[0]!, project };
  };

  it('names a circuit between two lines by the pair, and the currents by their lines', () => {
    const { supply, result, project } = on(208, 4);
    expect(getPowerChains(result, supply)[0]!.label).toBe('C1 L1-L2');
    // One circuit between L1 and L2 loads these two lines and leaves the third one free
    const [l1, l2, l3] = project.phases!.amps;
    expect(l1).toBeGreaterThan(0);
    expect(l2).toBeCloseTo(l1);
    expect(l3).toBeCloseTo(0);
    expect(LINE_NAMES).toEqual(['L1', 'L2', 'L3']);
  });

  it('names a circuit by its line on 230 V and 120 V', () => {
    for (const voltage of [230, 120]) {
      const { supply, result } = on(voltage, 4);
      expect(getPowerChains(result, supply)[0]!.label).toBe('C1 L1');
    }
  });

  it('names the circuit that is close to its limit', () => {
    const { supply, cabling, result } = on(230, 13);
    const messages = getPowerMessages(result, checkPower(MAIN, result, cabling, supply), supply, 'ROE Ruby');
    expect(messages.map((m) => m.text)).toContain('C1 L1 is above 95% of the limit.');
  });

  it('names several in one line and counts a long rest', () => {
    expect(formatNearLimit(['P1', 'P2', 'P3'])).toBe('P1, P2 and P3 are above 95% of the limit.');
    expect(formatNearLimit(Array.from({ length: 11 }, (_, i) => `P${i + 1}`))).toBe(
      'P1, P2, P3, P4, P5, P6, P7, P8 and 3 more are above 95% of the limit.',
    );
  });
});

describe('the units a message concerns', () => {
  const screen = makeScreen('WALL', 8, 4, { removedPanels: ['1,8'] });
  const said = (chains: { panels: PanelKey[]; port: PortRef | null }[]) => {
    const setup = routed([screen], createControllerSetup({ family: 'novastar-mx', units: 3 }), undefined,
      createDataRouting({ edited: true, chains }));
    const cabling = resolveDataCabling([screen], setup);
    return getDataMessages(screen, cabling, checkData(screen, cabling), false);
  };
  const unitsOf = (messages: ReturnType<typeof said>, text: string) =>
    messages.find((m) => m.text.includes(text))!.units;

  it('are those whose chains or ports it names', () => {
    const messages = said([
      // A panel of this chain is run over by the one of unit C as well
      { panels: columns(4, [1]), port: { unit: 1, port: 1 } },
      { panels: ['1,8', '2,8'], port: { unit: 2, port: 1 } },
      { panels: [...columns(4, [2]), '1,1'], port: { unit: 3, port: 1 } },
      // There is no unit F: the chain gets a port of another one
      { panels: columns(4, [3]), port: { unit: 6, port: 1 } },
    ]);
    expect(unitsOf(messages, 'in two chains')).toEqual([1, 3]);
    expect(unitsOf(messages, 'removed panel')).toEqual([2]);
    expect(unitsOf(messages, 'no unit F')).toContain(6);
    expect(unitsOf(messages, 'no unit F')).toHaveLength(2);
  });

  it('are none for one about the whole screen, and none are kept with a single unit', () => {
    const one = routed([CENTER], MX40);
    const own = one.screens[CENTER.id]!;
    one.screens[CENTER.id] = { ...own, data: { ...own.data!, startUnit: 2 } };
    const cabling = resolveDataCabling([CENTER], one);
    const messages = getDataMessages(CENTER, cabling, checkData(CENTER, cabling), true);
    expect(messages.length).toBeGreaterThan(0);
    for (const message of messages) expect(message.units).toBeUndefined();
  });
});

describe('moved ports', () => {
  const moved = (port: number) => ({
    stored: { unit: 2, port },
    port: port > 2 ? null : { unit: 1, port: port + 10 },
    problem: 'no-unit' as const,
    units: 1,
  });

  it('are said once for all chains', () => {
    expect(formatPortsChanged([moved(1), moved(3)])).toBe(
      '2 chains cannot use the ports of the plan: B-P1 is now on P11 and B-P3 has no port.',
    );
  });

  it('are counted when there are many', () => {
    expect(formatPortsChanged(Array.from({ length: 9 }, (_, i) => moved(i + 1)))).toContain('and 3 more.');
  });
});
