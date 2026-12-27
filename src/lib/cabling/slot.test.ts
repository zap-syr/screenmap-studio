import { describe, expect, it } from 'vitest';
import { cablingReducer, type CablingAction, type CablingState } from '../../store/cablingReducer';
import type { CablingMode } from '../../types/cabling';
import { createCablingSetup } from './defaults';
import { getScreenCablingState } from './screenState';
import { getMessageSlot } from './slot';
import { CENTER, MX40, columns, makeScreen } from './testScreens';

const run = (from: CablingState, ...actions: CablingAction[]) => actions.reduce<CablingState>(cablingReducer, from);
const slotOf = (s: CablingState, mode: CablingMode) => {
  const screen = s.patterns[0]!;
  return getMessageSlot(getScreenCablingState(s.patterns, s.cabling, screen, mode), s.cabling, mode);
};

const start: CablingState = { patterns: [CENTER], cabling: { ...createCablingSetup(), controller: { ...MX40 } } };
const figures: CablingAction = { type: 'cabling/panelPower', id: 'CENTER', patch: { maxW: 210 } };
const drawColumns = (mode: CablingMode, ...cols: number[]): CablingAction => ({
  type: 'cabling/drawChain', mode, id: 'CENTER', index: null, path: columns(6, cols),
});

describe('the message over the table', () => {
  it('says the limit while there is nothing to do, or why there is no result', () => {
    expect(slotOf(start, 'power').slot).toMatchObject({ tone: 'limit', text: 'No result without the maximum power.' });
    expect(slotOf(run(start, figures), 'power').slot).toMatchObject({ tone: 'limit', actions: [] });
    expect(slotOf(start, 'data').slot.text).toMatch(/^Up to [\d,]+ px per port$/);
  });

  it('offers to route the free panels', () => {
    const { slot } = slotOf(run(start, figures, drawColumns('power', 1)), 'power');
    expect(slot).toMatchObject({ tone: 'free', actions: ['route-rest'] });
    expect(slot.text).toMatch(/panels are not connected\.$/);
  });

  it('offers the fix of an overload, and names all of them', () => {
    const one = slotOf(run(start, figures, drawColumns('power', 1, 2, 3, 4)), 'power');
    expect(one.slot).toMatchObject({ tone: 'error', actions: ['fix'], indices: [0] });
    expect(one.slot.text).toMatch(/^C1 is above the limit\. Move \d+ panels to another circuit\.$/);
    // The overload is said once, in the slot
    expect(one.rest.filter((m) => m.tone === 'error')).toEqual([]);

    const two = slotOf(
      run(start, figures, drawColumns('power', 1, 2, 3, 4), drawColumns('power', 5, 6, 7, 8)), 'power',
    );
    expect(two.slot.indices).toEqual([0, 1]);
    expect(two.slot.text).toMatch(/^2 circuits are above the limit: C1 by \d+ panels, C2 by \d+\.$/);
  });

  it('gives the reason where nothing can be cut', () => {
    const big = run(
      start,
      { type: 'cabling/panelPower', id: 'CENTER', patch: { maxW: 9000 } },
      { type: 'cabling/autoRoute', mode: 'power', id: 'CENTER' },
    );
    const { slot } = slotOf(big, 'power');
    expect(slot).toMatchObject({ tone: 'error', actions: [] });
    expect(slot.text).toContain('One panel draws more than a circuit allows.');
  });

  it('asks for a unit when no port is left for what Fix would move', () => {
    // A port carries one column, and the ten mains of the controller each hold a chain
    const screen = makeScreen('CENTER', 12, 6);
    const portPx = 6 * screen.panelResX * screen.panelResY;
    let s = run(
      { ...start, patterns: [screen] },
      { type: 'cabling/controller', patch: { backup: true, portPx } },
      drawColumns('data', 1, 2),
    );
    for (let column = 3; column <= 11; column++) s = run(s, drawColumns('data', column));
    const { slot } = slotOf(s, 'data');
    expect(slot).toMatchObject({ tone: 'error', actions: ['add-unit'], text: 'P1 is over. No port is free.' });
  });

  /** Presses the offered "Fix" and says whether any chain is still over and any unit still too full. */
  const fixed = (s: CablingState) => {
    const { slot } = slotOf(s, 'data');
    expect(slot.actions).toEqual(['fix']);
    const next = run(s, { type: 'cabling/fix', mode: 'data', id: s.patterns[0]!.id, indices: slot.indices });
    expect(next).not.toBe(s);
    const screen = next.patterns[0]!;
    const state = getScreenCablingState(next.patterns, next.cabling, screen, 'data');
    return {
      over: state.dataResult.chains.filter((chain) => chain.load?.level === 'over' || !chain.port).length,
      full: state.data.result.units.filter((unit) => unit.chainsToMove > 0).length,
      before: getScreenCablingState(s.patterns, s.cabling, s.patterns[0]!, 'data').dataResult.chains,
      after: state.dataResult.chains,
      stored: next.cabling.screens[screen.id]!.data!.chains,
    };
  };

  it('fixes a chain whose stored port is on a unit that is gone', () => {
    const wall = makeScreen('CENTER', 12, 6);
    const s = run(
      { ...start, patterns: [wall] },
      { type: 'cabling/controller', patch: { units: 2, portPx: 12 * 192 * 192 } },
      { type: 'cabling/drawChain', mode: 'data', id: 'CENTER', index: null, path: columns(6, [1]), port: { unit: 2, port: 3 } },
      { type: 'cabling/drawChain', mode: 'data', id: 'CENTER', index: 0, path: columns(6, [1, 2, 3]) },
      { type: 'cabling/drawChain', mode: 'data', id: 'CENTER', index: null, path: columns(6, [4]), port: { unit: 2, port: 5 } },
      { type: 'cabling/controller', patch: { units: 1 } },
    );
    const result = fixed(s);
    expect(result).toMatchObject({ over: 0, full: 0 });
    // The cut chain keeps the port it had on screen, the other one its stored port
    expect(result.after[0]!.port).toEqual(result.before[0]!.port);
    expect(result.stored[1]!.port).toEqual({ unit: 2, port: 5 });
  });

  it('fixes a chain whose stored port the model does not have, and does not move it', () => {
    const wall = makeScreen('CENTER', 12, 6);
    const s = run(
      { ...start, patterns: [wall] },
      { type: 'cabling/drawChain', mode: 'data', id: 'CENTER', index: null, path: columns(6, [1, 2]), port: { unit: 1, port: 9 } },
      { type: 'cabling/model', family: 'brompton', device: 's4' },
      { type: 'cabling/controller', patch: { backup: false, portPx: 6 * 192 * 192 } },
    );
    const result = fixed(s);
    expect(result).toMatchObject({ over: 0, full: 0 });
    expect(result.after[0]!.port).toEqual(result.before[0]!.port);
  });

  it('cuts to what a unit takes where that is less than a port, and offers no unit for a panel above it', () => {
    // A T1: its one port carries 525,000 px, the whole unit 500,000
    const model: CablingAction = { type: 'cabling/model', family: 'brompton', device: 't1' };
    const one: CablingAction = { type: 'cabling/controller', patch: { backup: false, units: 1 } };
    const wall = makeScreen('CENTER', 4, 4);
    // All 16 panels in one chain, 589,824 px
    const chain = run({ ...start, patterns: [wall] }, model, one, {
      type: 'cabling/drawChain', mode: 'data', id: 'CENTER', index: null, path: columns(4, [1, 2, 3, 4]),
    });
    expect(slotOf(chain, 'data').slot.actions).toEqual(['add-unit']);
    const room = run(chain, { type: 'cabling/controller', patch: { units: 2 } });
    expect(fixed(room)).toMatchObject({ over: 0, full: 0 });

    // One panel of 720 x 720 px fits the port, but no unit
    const large = makeScreen('CENTER', 2, 2, { panelResX: 720, panelResY: 720 });
    const none = run({ ...start, patterns: [large] }, model, one, {
      type: 'cabling/drawChain', mode: 'data', id: 'CENTER', index: null, path: ['1,1', '2,1'],
    });
    expect(slotOf(none, 'data').slot.actions).toEqual([]);
  });

  it('says the real reason on a screen that takes not one panel on a circuit', () => {
    const s = run(start, { type: 'cabling/panelPower', id: 'CENTER', patch: { maxW: 9000 } });
    expect(slotOf(s, 'power').slot).toMatchObject({
      tone: 'error', actions: [], text: 'One panel draws more than a circuit allows. Check the panel figures or the breaker.',
    });
  });
});
