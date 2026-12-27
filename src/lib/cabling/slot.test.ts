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
});
